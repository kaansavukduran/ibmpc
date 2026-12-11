// English UI for the stand-alone desk. The guest disk and the keyboard legends stay as supplied.
export function localizeDesk(tour) {
  document.documentElement.lang = "en";
  document.title = "Virtual IBM PC 5150";
  const $ = s => document.querySelector(s);
  const labels = {
    ".bar .home": "‹ Museum", "#status": "Off", "#btn-lang": "TR", ".more summary": "Tools ▾",
    "#btn-power": "Turn on", "#btn-use": "Zoom to screen", "#btn-inside": "Open case", "#btn-lessons": "Lessons",
    "#btn-monitor": "Monitor", "#btn-diskA": "Eject A", "#btn-diskB": "Insert blank B", "#btn-putback": "Refit all parts",
    "#pc-parts": "Parts and assembly ↗", "#btn-sharp": "Sharp screen", "#btn-save": "Download A (.img)",
    "#btn-wipe": "Restore original disks", "#btn-about": "About", ".menu p:not(.menu-h)": "Your files stay in this browser between visits.",
    "#lessons h1": "Learn the IBM PC", "[data-tab=ders]": "Lesson", "[data-tab=icerik]": "Contents", "[data-tab=sozluk]": "Commands",
    ".lessons-foot summary": "Key guide", ".lessons-foot p": "Type on your keyboard or use the 3D keys. Shift, Ctrl and Alt stay down until the next key.",
    "#btn-reset": "Reset progress", ".typebar label": "Type", "#btn-keys": "Special keys", "#pointer span": "Click here",
    "#welcome h2": "Welcome!", "#welcome p": "This 3D IBM PC runs FreeDOS. Try it yourself.",
    "#welcome p:nth-of-type(2)": "Follow the guide at the bottom.", "#welcome .dim": "Drag to rotate. Pinch or scroll to zoom.",
    "#welcome button": "Start →",
  };
  for (const [selector, text] of Object.entries(labels)) $(selector).textContent = text;
  const sequence = (selector, words) => document.querySelectorAll(selector).forEach((el, i) => { el.textContent = words[i]; });
  sequence(".menu-h", ["Hardware", "View", "Floppies"]);
  sequence("[data-view]", ["Overview", "Screen", "Keyboard", "Back"]);
  sequence(".keys dd", ["run a command", "erase the last letter", "recall a command", "interrupt a program", "finish COPY CON", "open the EDIT menu", "restart"]);
  sequence("#welcome li", ["Read the current step.", "Tap the cyan label or the part it points to.", "The next step appears when you finish."]);
  $(".file").firstChild.textContent = "Insert your .img file in A";
  $("#btn-lang").lang = "tr";
  $("#typebar-input").placeholder = "Type here";
  const aria = { "#scene": "3D IBM PC. Drag to turn, scroll to zoom, click parts to explore.", ".tools": "Controls",
    "#btn-lang": "TR · Türkçe", ".menu-row[role=group]": "View", "#lessons": "Course", ".progress": "Progress" };
  for (const [sel, text] of Object.entries(aria)) $(sel).setAttribute("aria-label", text);
  for (const el of document.querySelectorAll('[aria-label="Kapat"]')) el.setAttribute("aria-label", "Close");
  for (const el of document.querySelectorAll("[title]")) el.title = el.textContent;
  $("#about h2").textContent = "About this PC";
  const about = $("#about");
  const links = [...about.querySelectorAll("a")];
  const body = document.createElement("section");
  body.innerHTML = `<p>The IBM PC 5150 debuted on 12 August 1981. The model shows an early 64 KB system with two drives and five 8-bit slots. The colour monitor is based on the 1983 IBM 5153.</p>
    <p>Dimensions and wire routes are estimates. DIP positions are illustrative. The model lifts the shell vertically. The real cover slid forward with the bezel.</p>
    <h3>Running profile</h3><p>v86 runs x86 code with SeaBIOS, FreeDOS 1.3 and 1.44 MB disk images. Speed differs from a 4.77 MHz 8088 with 160 KB disks. DOS has 640 KB of conventional memory and 1 MB of extended memory. The practice files retain their original Turkish names.</p>
    <p>This educational reconstruction is independent of IBM.</p>
    <h3>Sources and licences</h3><p>FreeDOS components include GPL, BSD and public-domain software. v86 uses BSD-2, SeaBIOS LGPL and Three.js MIT.</p>`;
  links.at(-1).textContent = "FreeDOS sources";
  for (const link of links) body.append(link, " ");
  about.replaceChildren(about.querySelector("form"), about.querySelector("h2"), body);
  return {
    ...Object.fromEntries(tour.map(p => [p.part, [p.name, p.t]])),
    power: ["Power switch", "The red rocker switches the system unit and its monitor outlet."],
    monitorPower: ["Monitor switch", "This button controls the display independently when the PC has power."],
    crt: ["CRT", "An electron beam lights the phosphor coating. Double-click to move closer."],
    disk: ["Floppy disk", "Click to insert or eject the magnetic disk."],
    keyboard: ["83-key Model F", "Use the number pad for arrow keys with Num Lock off."],
  };
}
