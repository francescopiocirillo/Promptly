// The popup runs at the PWA origin. No prompt or clipboard data enters the extension.
const picker =
  "https://francescopiocirillo.github.io/Promptly/quick.html?popup=1";
let opening = false;
async function launch() {
  if (opening) return;
  opening = true;
  try {
    const current = await chrome.windows.getLastFocused();
    const width = Math.min(640, current.width || 640);
    const height = Math.min(460, current.height || 460);
    await chrome.windows.create({
      url: picker,
      type: "popup",
      focused: true,
      width,
      height,
      left: Math.round(
        (current.left || 0) + ((current.width || width) - width) / 2,
      ),
      top: Math.round(
        (current.top || 0) + ((current.height || height) - height) / 2,
      ),
    });
  } catch {
    await chrome.tabs.create({ url: picker });
  } finally {
    opening = false;
  }
}
chrome.action.onClicked.addListener(launch);
chrome.commands.onCommand.addListener((name) => {
  if (name === "quick-copy") launch();
});
