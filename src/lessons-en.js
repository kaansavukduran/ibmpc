// Only the prose changes. DOS commands, disk contents, checks, item order and saved ids stay shared.
import { CHAPTERS, DICTIONARY, COACH } from "./lessons.js";

const lessons = {
  parts: ["On the desk", "The system unit houses the processor, memory and two drives. The monitor shows the output and the keyboard sends input.", "A cassette socket let the entry model use tape.",
    ["Tap the drive marker. A is on the left and B is on the right.", "Tap the monitor marker.", "Tap the floppy disks on the desk."], "Where did this PC keep files?", "On removable disks. This configuration has no hard drive."],
  floppy: ["Insert a disk", "The lever lowers the head onto the magnetic disk.", "Insert a 5¼-inch disk label up, oval opening first. Keep fingers off the magnetic surface.",
    ["Click drive A to eject the system disk.", "Click the white SISTEM disk. Watch the lever close."], "What comes after insertion?", "Close the drive lever."],
  boot: ["Watch the PC start", "The BIOS checks hardware during POST, then reads the boot sector into memory. A&gt; means DOS is ready.", "A short beep signalled a successful test. A machine without a boot disk could enter Cassette BASIC.",
    ["Press the round button at the bottom right of the monitor.", "Press the red switch on the right of the case.", "Wait for <code>A&gt;</code> and the blinking cursor."], "When does POST run?", "Before DOS loads, at power-on."],
  keys: ["Meet the keyboard", "Enter runs a command. Backspace erases a character.", "The 83-key Model F had no lock lights. F1 to F10 were on the left.",
    ["Run <kbd>VER</kbd> to read the version.", "Type a few letters and erase them with Backspace before pressing Enter.", "Press F3 then Enter to repeat VER."], "Where is the up arrow?", "On keypad 8 with Num Lock off."],
  reboot: ["Restart", "Try Ctrl+C to interrupt a program. Ctrl+Alt+Del restarts the PC.", "A warm restart skipped the long memory test. Wait for the disk light to go out before switching off.",
    ["Press Ctrl+Alt+Del or use C+A+Del under Special keys.", "Wait for A&gt; again."], "What if a program hangs?", "Try Ctrl+C, then a warm restart. Power off as a last resort."],
  prompt: ["Prompt, date and time", "The prompt identifies the active drive. Press Enter to keep a value.", "The original system lacked a battery-backed clock.",
    ["Run DATE and press Enter to keep the date.", "Run TIME and press Enter.", "Clear the screen with CLS."], "What does A&gt; tell you?", "Drive A is active and DOS is waiting."],
  dir: ["List files with DIR", "A wildcard matches several names. A switch changes the output.", "Classic DOS names use up to eight characters and a three-character extension.",
    ["Run DIR. Find bytes free at the bottom.", "Run DIR /W for a wide listing.", "Run DIR *.TXT to find text files.", "Try DIR /P and press a key to continue."], "How do you list BASIC files?", "DIR *.BAS"],
  folders: ["Navigate directories", "CD changes directory, MD makes one and RD removes an empty one.", "Subdirectories arrived in DOS 2.",
    ["Run CD DERSLER.", "Run CD to display your location.", "List with DIR then run CD .. to go up.", "Run MD BENIM and enter it with CD BENIM.", "Return with CD \\ and run TREE."], "How do you return to the root?", "CD \\"],
  path: ["Find programs with PATH", "The command interpreter looks in the current directory and then along PATH.", "On floppy systems a program could require a disk change.",
    ["Run PATH to see the search directories.", "Try MERHABA and read the error.", "Run MEM. DOS finds it in A:\\DOS."], "Why does MEM work elsewhere?", "Its folder is on PATH."],
  type: ["Read text", "TYPE displays text. MORE pauses after a page.", "A text screen usually had just 25 rows.",
    ["Run TYPE \\DERSLER\\NOT.TXT.", "Try TYPE \\DERSLER\\OKU.TXT | MORE and press a key at each pause."], "How do you pause long output?", "Pipe it to MORE."],
  copycon: ["Write with COPY CON", "CON is the console. Copying its input creates a file.", "Ctrl+Z marks the end of keyboard input.",
    ["Return with CD \\ then run COPY CON MEKTUP.TXT.", "Write a line, press Enter, then Ctrl+Z and Enter.", "Read it with TYPE MEKTUP.TXT."], "How do you finish input?", "Ctrl+Z and Enter."],
  edlin: ["Edit by line", "EDLIN works with numbered lines.", "The 1981 editor fits in very little memory. This exercise uses FreeDOS EDLIN.",
    ["Run EDLIN LISTE2.TXT and look for *.", "Enter I, type three lines and end with a single period on its own line.", "List with 1,3L then enter 2 and replace that line.", "Write with W. Quit with Q and confirm with Y."], "What does W do?", "Writes the file."],
  edit: ["Full-screen editing", "EDIT gives you a cursor and menus.", "Full-screen EDIT came later than the original PC.",
    ["Run EDIT MEKTUP.TXT.", "Add a line at the end. Press Alt, F, S to save.", "Exit with Alt, F, X.", "Read the new line with TYPE MEKTUP.TXT."]],
  manage: ["Copy, rename and delete", "COPY makes another file, REN changes a name and DEL erases it.", "DOS had no recycle bin. Check the name before deleting.",
    ["Run COPY MEKTUP.TXT YEDEK.TXT.", "Run REN YEDEK.TXT ESKI.TXT then DIR *.TXT.", "Remove the copy with DEL ESKI.TXT."], "Which command keeps the original?", "COPY"],
  redirect: ["Redirect and filter", "Use &gt; to write output, &gt;&gt; to append and | to pass output to another program.", "Pipes can use temporary disk space.",
    ["Run DIR &gt; LISTEM.TXT then TYPE LISTEM.TXT.", "Sort with SORT &lt; \\DERSLER\\LISTE.TXT.", 'Run TYPE \\DERSLER\\LISTE.TXT | FIND "an". Case matters.'], "How do you append?", "Use &gt;&gt;."],
  attrib: ["Protect a file", "The R attribute makes a file read-only.", "A write-protect tab protects the whole disk.",
    ["Run ATTRIB +R MEKTUP.TXT.", "Try DEL MEKTUP.TXT. Expect an error.", "Remove protection with ATTRIB -R MEKTUP.TXT."]],
  driveb: ["Drive B and read errors", "Select a drive by typing its letter and a colon.", "An open lever could also leave a drive unready.",
    ["Run DIR B: with B empty. Press F or A to cancel.", "Click the blue disk to insert it in B.", "Run B: then DIR. Return with A:."], "What does Retry do?", "It tries the disk operation again."],
  format: ["Format a blank disk", "FORMAT erases the target. Use the empty practice disk in B only.", "Formatting prepares tracks and a file system.",
    ["Check B contains the blank disk. Run FORMAT B: and confirm with Enter. Choose a label of up to 11 characters.", "Answer N when asked to format another disk."]],
  backup: ["Back up files", "COPY handles files. XCOPY can include subdirectories.", "Two drives saved repeated disk swaps.",
    ["Run COPY A:\\DERSLER\\*.BAS B:.", "Run XCOPY A:\\DERSLER B:\\DERSLER /S /I.", "Verify with DIR B:\\DERSLER."]],
  label: ["Name a disk", "VOL reads the volume label and LABEL changes it.", "A volume label identifies the disk independently of its sleeve.",
    ["Run VOL B:.", "Run LABEL B: then enter YEDEK."]],
  bat1: ["Your first batch file", "A BAT file runs a sequence of commands. PAUSE waits for a key.", "Small batch files often started a program for the user.",
    ["Enter these lines, then Ctrl+Z and Enter.<br>COPY CON SELAM.BAT<br>@ECHO OFF<br>ECHO Merhaba, ben bir toplu is dosyasiyim<br>PAUSE<br>DIR /W", "Run SELAM and press a key at the pause."]],
  bat2: ["Arguments, loops and choices", "%1 takes the first argument. FOR visits each item in a list.", "CHOICE came later with DOS 6.",
    ["Enter these lines, then Ctrl+Z and Enter.<br>COPY CON SAY.BAT<br>@ECHO OFF<br>FOR %%S IN (bir iki uc) DO ECHO Sayi: %%S<br>ECHO Merhaba %1", "Run SAY DUNYA. Watch DUNYA replace %1.", "Run CHOICE /C:EH Devam edilsin mi and press E or H."]],
  autoexec: ["AUTOEXEC.BAT and PROMPT", "DOS runs AUTOEXEC.BAT at startup. $P is the path and $G is the greater-than sign.", "PC DOS used a short drive prompt by default.",
    ["Read TYPE \\AUTOEXEC.BAT.", "Run PROMPT $P$G to show your path.", "To keep the change you can replace $N$G with $P$G in AUTOEXEC.BAT. This is optional."]],
  basic1: ["BASIC as a calculator", "Direct mode runs a statement immediately.", "Here you use Bywater BASIC. The IBM PC also had BASIC in ROM.",
    ["Run BWBASIC.", "Enter PRINT 7 * 6 and look for 42.", 'Enter PRINT "MERHABA" to print text.']],
  basic2: ["Numbered lines", "A line number stores a statement for later. GOTO jumps to another line.", "Line numbers left room for insertions.",
    ['Enter 10 PRINT "MERHABA DUNYA" then 20 GOTO 10.', "Enter RUN. Stop the loop with Ctrl+C.", "Enter LIST to see the program."]],
  basic3: ["INPUT and IF", "INPUT reads a value. IF chooses a branch. String names end in $.", "Short names saved space in early BASIC programs.",
    ['Enter the lines below and type an age when asked.<br>NEW<br>10 INPUT "YASIN"; Y<br>20 IF Y &gt;= 18 THEN PRINT "YETISKIN" ELSE PRINT "COCUK"<br>RUN']],
  basic4: ["FOR, SAVE and LOAD", "NEXT advances the counter. SAVE and LOAD move code between memory and disk.", "The cassette version could save to tape.",
    ["Enter these lines.<br>NEW<br>10 FOR I = 1 TO 5<br>20 PRINT I, I * I<br>30 NEXT I<br>RUN", 'Enter SAVE "KARE.BAS", NEW, LOAD "KARE.BAS" and LIST on separate lines.', "Return with SYSTEM then run DIR *.BAS."]],
  basic5: ["Read a guessing game", "RND produces a random value. INT rounds it down.", null,
    ["Play BWBASIC \\DERSLER\\TAHMIN.BAS.", "After the game enter LIST. Read the hints in lines 80 and 90.", "Enter 30 S = INT(RND * 10) + 1 then RUN to limit the range to 1–10. Exit with SYSTEM."]],
  system: ["Memory and display", "MEM shows available memory. MODE changes the number of columns.", "CGA supports 40- and 80-column text.",
    ["Run MEM.", "Try MODE CO40 then restore MODE CO80."]],
  games: ["Games on disk", "Look for EXE, COM and BAT files and type a name to start one.", "Games were often distributed on floppy disks.",
    ["Run CD \\OYUNLAR then DIR.", "Run a program such as ELIZA. Try English input and exit before continuing."]],
  inside: ["Open the case", "An open architecture allowed owners to add expansion cards.", "Unplug before servicing. The original cover slides forward. The model lifts it for visibility.",
    ["Turn the PC off and use Open case under Tools.", "Visit at least four components with Next part.", "Remove a part and put it back.", "Close the case when done."]],
  shutdown: ["Shut down safely", "Save your files and leave the program. Wait for the drive light to go out.", "The switched monitor outlet lost power with the PC.",
    ["Return to the DOS prompt. Start the PC again if needed.", "Eject the disk from B.", "Use the red switch. Your disks stay in this browser."]],
};

const chapters = {
  c1: ["First steps", [
    ["Which device usually causes error 301?", ["Disk","Keyboard","Monitor"], "A stuck key can trigger a keyboard error."],
    ["Disk inserted but drive not ready. Check what first?", ["Drive lever","Monitor","Caps Lock"], "The lever brings the head down."],
    ["How do you write-protect a 5¼-inch disk?", ["Cover the notch","Flip the disk","Remove the label"], "Covering the notch blocks writing."],
  ]],
  c2: ["Speaking DOS", [
    ["Which name fits DOS 8.3?", null, "Eight characters for the name and three for the extension."],
    ["Which command always returns to the root?", null, "A backslash alone refers to the root."],
    ["What is /W in DIR /W?", ["File name","Switch","Drive"], "It asks for a wide listing."],
  ]],
  c3: ["Files", [
    ["Where did DIR > A.TXT send the list?", ["Nowhere","Into A.TXT","To a printer"], "The greater-than sign redirects output."],
    ["Which prompt belongs to EDLIN?", null, "Look for the asterisk."],
    ["What can cause Access denied?", ["Read-only file","Missing file","Unknown command"], "Check the R attribute."],
  ]],
  c4: ["Floppy disks", [
    ["What does FORMAT A: erase?", ["Nothing","System disk in A","Only B"], "Check the target drive before formatting."],
    ["Which switch makes a boot disk?", null, "/S transfers system files."],
  ]],
  c5: ["Batch files", [
    ["What does @ECHO OFF do?", ["Switch off the screen","Hide commands as they run","Delete a file"], "Programs can still print their own output."],
    ["Which batch file runs at startup?", null, "DOS checks the root directory for AUTOEXEC.BAT."],
  ]],
  c6: ["Programming in BASIC", [
    ["How do A$ and A differ?", ["They are identical","A$ holds text and A a number","A$ is invalid"], "The dollar sign marks a string."],
    ["How do you insert line 15?", ["Type 15 PRINT ...","NEW","RUN 15"], "Numbered statements go into the program."],
  ]],
  c7: ["System, games and hardware", [
    ["Check what before switching off?", ["Drive lights off","Caps Lock","Time"], "Interrupting a write can damage a file."],
    ["What helped the PC spread?", ["Fastest CPU","Open architecture and slots","Built-in hard disk"], "Other manufacturers could supply cards."],
  ]],
};

const definitions = [
  ["Basics", "list files", "clear screen", "DOS version", "date", "time", "change drive"],
  ["Directories", "show or change directory", "go up", "create directory", "remove empty directory", "show tree", "delete directory and contents"],
  ["Files", "display text", "pause at each page", "copy", "write from keyboard", "rename", "delete", "copy a tree", "file attributes", "compare files"],
  ["Text", "line editor", "full-screen editor", "filter lines", "sort", "write or append output"],
  ["Disks", "format and erase", "copy disk", "rename volume", "show volume label"],
  ["System", "memory", "display mode", "search path", "change prompt", "display text", "ask for a choice"],
  ["Programs", "BASIC interpreter", "word guessing", "sudoku", "chat program", "falling blocks"],
  ["Keys", "interrupt", "end of input", "repeat last command", "restart", "print screen on original PC"],
];
const hints = ["Check spelling and PATH.", "Check the name and directory with DIR.", "Only A and B are available.", "Insert a disk and retry or press F to fail.", "Check the read-only attribute and write protection.", "Check the directory name with DIR.", "Supply the missing file or drive.", "Check the option after the slash.", "Check quotes, commas and spelling.", "Choose another file name.", "The disk is full.", "Check the path and spaces in the command."];

export const courseEN = {
  CHAPTERS: CHAPTERS.map(c => {
    const [title, questions] = chapters[c.id];
    return { ...c, title,
      missions: c.missions.map(m => {
        const [title, intro, real, texts, q, a] = lessons[m.id];
        const steps = m.steps.map((s, i) => ({ ...s, t: texts[i], ack: s.ack && "Continue" }));
        return { ...m, title, intro, real, steps, recall: q ? { q, a } : null };
      }),
      quiz: c.quiz.map((item, i) => {
        const [q, choices, why] = questions[i];
        return { q, opts: choices || item.opts, a: item.a, why };
      }),
    };
  }),
  COACH: COACH.map(([re], i) => [re, hints[i]]),
  DICTIONARY: DICTIONARY.map(([, rows], i) => [definitions[i][0], rows.map(([key,, ex], j) => [key, definitions[i][j + 1], ex])]),
};
