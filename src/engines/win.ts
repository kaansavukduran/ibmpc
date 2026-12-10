// Windows shells: PowerShell and cmd (one chunk; cmd uses PsExit of PowerShell)
export { PwshShell, PsExit } from '../pwsh/shell';
export { CmdShell, WIN_VERSION } from '../cmd/shell';
export { CMDLETS, EXTERNALS } from '../pwsh/cmdlets';
export { COMMANDS as CMD_COMMANDS } from '../cmd/commands';
