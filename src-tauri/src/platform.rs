#[cfg(target_os = "macos")]
mod mac {
    extern "C" {
        fn front_pid() -> i32;
        fn copy_text(s: *const std::ffi::c_char) -> bool;
        fn activate_pid(pid: i32);

    }
    pub fn front() -> isize {
        unsafe { front_pid() as isize }
    }
    pub fn copy(text: &str) -> bool {
        std::ffi::CString::new(text).is_ok_and(|s| unsafe { copy_text(s.as_ptr()) })
    }
    pub fn activate(id: isize) {
        unsafe { activate_pid(id as i32) }
    }
}
#[cfg(target_os = "macos")]
pub use mac::*;
#[cfg(windows)]
mod win {
    use windows_sys::Win32::UI::WindowsAndMessaging::*;
    pub fn front() -> isize {
        unsafe { GetForegroundWindow() as isize }
    }
    pub fn copy(text: &str) -> bool {
        arboard::Clipboard::new()
            .and_then(|mut c| c.set_text(text))
            .is_ok()
    }
    pub fn activate(id: isize) {
        unsafe {
            SetForegroundWindow(id as _);
        }
    }
}
#[cfg(windows)]
pub use win::*;

#[cfg(all(test, windows))]
mod tests {
    #[test]
    #[ignore = "Uses the clipboard of an isolated Windows runner"]
    fn clipboard_round_trip() {
        let prompt = "Review the changes — café 📋";
        assert!(super::copy(prompt));
        let text = arboard::Clipboard::new().unwrap().get_text().unwrap();
        assert_eq!(text, prompt);
    }
}
