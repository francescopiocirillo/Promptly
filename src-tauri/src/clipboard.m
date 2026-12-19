#import <AppKit/AppKit.h>


int front_pid(void) { return NSWorkspace.sharedWorkspace.frontmostApplication.processIdentifier; }
bool copy_text(const char *text){
  NSPasteboard *p = NSPasteboard.generalPasteboard;
  NSString *value = [NSString stringWithUTF8String:text];
  [p clearContents];
  return [p setString:value forType:NSPasteboardTypeString];
}
void activate_pid(int pid){
  if (pid<=0) return;
  NSRunningApplication *target=[NSRunningApplication runningApplicationWithProcessIdentifier:pid];
  if (!target || target.isActive) return;
  if (@available(macOS 14.0, *)) {
    [NSApp yieldActivationToApplication:target];
  }
  [target activateWithOptions:0];
}
