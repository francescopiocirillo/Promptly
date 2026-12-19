fn main() {
    #[cfg(target_os = "macos")]
    {
        println!("cargo:rerun-if-changed=src/clipboard.m");
        cc::Build::new()
            .file("src/clipboard.m")
            .flag("-fobjc-arc")
            .compile("clipboard");

        println!("cargo:rustc-link-lib=framework=AppKit");
    }
    println!("cargo:rerun-if-changed=../web");
    tauri_build::build()
}
