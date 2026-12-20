#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod platform;
use rusqlite::Connection;
use serde_json::{json, Value};
use std::sync::{
    atomic::{AtomicIsize, Ordering},
    Mutex,
};
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager,
};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
type ResultS<T> = Result<T, String>;
struct Store(Mutex<Connection>, AtomicIsize, Mutex<String>);
fn err(e: impl ToString) -> String {
    e.to_string()
}
// Only the library participates in the Dock. Quick Copy can take focus
// while Promptly remains a menu bar application.
fn library(app: &AppHandle) {
    #[cfg(target_os = "macos")]
    let _ = app.set_activation_policy(tauri::ActivationPolicy::Regular);
    let w = app.get_webview_window("main").unwrap();
    let _ = w.unminimize();
    let _ = w.show();
    let _ = w.set_focus();
}
fn launch(app: &AppHandle) {
    let q = app.get_webview_window("quick").unwrap();
    if q.is_visible().unwrap_or(false) {
        dismiss(app.clone());
        return;
    }
    app.state::<Store>()
        .1
        .store(platform::front(), Ordering::SeqCst);
    let _ = q.center();
    let _ = q.show();
    let _ = q.set_focus();
    let _ = q.emit("open-quick", ());
}
#[tauri::command]
fn dismiss(app: AppHandle) {
    let _ = app.get_webview_window("quick").unwrap().hide();
    let id = app.state::<Store>().1.swap(0, Ordering::SeqCst);
    if id != 0 {
        platform::activate(id);
    }
}
#[tauri::command]
fn open_quick(app: AppHandle) {
    launch(&app)
}
#[tauri::command]
fn read_data(app: AppHandle) -> ResultS<Value> {
    let st = app.state::<Store>();
    let db = st.0.lock().unwrap();
    let raw: String = db
        .query_row("SELECT data FROM library WHERE id=1", [], |row| row.get(0))
        .map_err(err)?;
    serde_json::from_str(&raw).map_err(err)
}
#[tauri::command]
fn save_data(app: AppHandle, data: Value) -> ResultS<()> {
    let raw = data.to_string();
    if raw.len() > 32 * 1024 * 1024 {
        return Err("Library too large (32 MB maximum)".into());
    }
    app.state::<Store>()
        .0
        .lock()
        .unwrap()
        .execute("UPDATE library SET data=? WHERE id=1", [raw])
        .map_err(err)?;
    Ok(())
}
#[tauri::command]
fn status(app: AppHandle) -> Value {
    json!({"auto":app.autolaunch().is_enabled().unwrap_or(false),"key":*app.state::<Store>().2.lock().unwrap()})
}
#[tauri::command]
fn startup(app: AppHandle, enabled: bool) -> ResultS<()> {
    (if enabled {
        app.autolaunch().enable()
    } else {
        app.autolaunch().disable()
    })
    .map_err(err)
}
#[tauri::command]
fn shortcut(app: AppHandle, key: String) -> ResultS<()> {
    let st = app.state::<Store>();
    let mut old = st.2.lock().unwrap();
    if *old == key {
        return Ok(());
    }
    let g = app.global_shortcut();
    g.register(key.as_str())
        .map_err(|_| "This shortcut is taken or unavailable. Choose another.")?;
    if !old.is_empty() {
        let _ = g.unregister(old.as_str());
    }
    *old = key;
    Ok(())
}
#[tauri::command]
fn put(app: AppHandle, text: String, id: String, quick: bool) -> ResultS<()> {
    if !platform::copy(&text) {
        return Err("Could not copy text".into());
    }
    if quick {
        dismiss(app.clone());
        let _ = app.emit_to("main", "used", id);
    }
    Ok(())
}
#[tauri::command]
async fn backup(app: AppHandle, export: bool) -> ResultS<Option<String>> {
    let dialog = app.dialog().file().add_filter("Promptly JSON", &["json"]);
    if export {
        let Some(f) = dialog.set_file_name("Promptly.json").blocking_save_file() else {
            return Ok(None);
        };
        let path = f.into_path().map_err(err)?;
        if !path
            .extension()
            .is_some_and(|e| e.eq_ignore_ascii_case("json"))
        {
            return Err("Use the .json extension".into());
        }
        std::fs::write(
            path,
            serde_json::to_string_pretty(&read_data(app.clone())?).map_err(err)?,
        )
        .map_err(err)?;
        Ok(Some("ok".into()))
    } else {
        let Some(f) = dialog.blocking_pick_file() else {
            return Ok(None);
        };
        let path = f.into_path().map_err(err)?;
        if std::fs::metadata(&path).map_err(err)?.len() > 48 * 1024 * 1024 {
            return Err("File too large".into());
        }
        Ok(Some(std::fs::read_to_string(path).map_err(err)?))
    }
}
#[tauri::command]
fn exit_app(app: AppHandle) {
    app.exit(0)
}
fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| library(app)))
        .plugin(
            tauri_plugin_autostart::Builder::new()
                .arg("--hidden")
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _, ev| {
                    if ev.state() == ShortcutState::Pressed {
                        // Return from the OS hotkey callback before changing focus.
                        let handle = app.clone();
                        std::thread::spawn(move || {
                            let a = handle.clone();
                            let _ = handle.run_on_main_thread(move || launch(&a));
                        });
                    }
                })
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            exit_app, open_quick, dismiss, read_data, save_data, status, startup, shortcut, put,
            backup
        ])
        .setup(setup)
        .on_window_event(|w, event| match event {
            tauri::WindowEvent::CloseRequested { api, .. } => {
                api.prevent_close();
                if w.label() == "quick" {
                    dismiss(w.app_handle().clone());
                } else if w.hide().is_ok() {
                    #[cfg(target_os = "macos")]
                    let _ = w
                        .app_handle()
                        .set_activation_policy(tauri::ActivationPolicy::Accessory);
                }
            }
            tauri::WindowEvent::Focused(false) if w.label() == "quick" => {
                let _ = w.hide();
            }
            _ => {}
        })
        .build(tauri::generate_context!())
        .expect("Promptly failed to launch")
        .run(|_app, _event| {
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen {
                has_visible_windows: false,
                ..
            } = _event
            {
                library(_app)
            }
        });
}

fn setup(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    // Retain the original library when switching macOS bundle identity.
    #[cfg(target_os = "macos")]
    let dir = app.path().data_dir()?.join("it.promptly.desktop");
    #[cfg(not(target_os = "macos"))]
    let dir = app.path().app_data_dir()?;
    std::fs::create_dir_all(&dir)?;
    let db = Connection::open(dir.join("prompts.sqlite"))?;
    db.execute_batch("CREATE TABLE IF NOT EXISTS library(id INTEGER PRIMARY KEY,data TEXT NOT NULL); INSERT OR IGNORE INTO library VALUES(1,'null');")?;
    app.manage(Store(
        Mutex::new(db),
        AtomicIsize::new(0),
        Mutex::new(String::new()),
    ));
    let key = read_data(app.handle().clone())
        .ok()
        .and_then(|v| v["key"].as_str().map(String::from))
        .unwrap_or_else(|| "CommandOrControl+Shift+Space".into());
    let _ = shortcut(app.handle().clone(), key);
    let open = MenuItem::with_id(app, "open", "Open Promptly", true, None::<&str>)?;
    let quick = MenuItem::with_id(app, "quick", "Quick Copy", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit Promptly", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &quick, &quit])?;
    let mut tray = TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("Promptly")
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => library(app),
            "quick" => launch(app),
            "quit" => app.exit(0),
            _ => {}
        });
    #[cfg(target_os = "macos")]
    {
        tray = tray.icon_templated(tauri::image::Image::from_bytes(include_bytes!(
            "../icons/tray.png"
        ))?);
    }
    #[cfg(windows)]
    {
        tray = tray.icon(app.default_window_icon().unwrap().clone());
    }
    tray.build(app)?;
    if std::env::args().any(|a| a == "--hidden") {
        #[cfg(target_os = "macos")]
        app.handle()
            .set_activation_policy(tauri::ActivationPolicy::Accessory)?;
    } else {
        library(app.handle())
    }
    Ok(())
}
