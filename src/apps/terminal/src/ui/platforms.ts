import { PROFILES, type Profile } from '../term/profiles';

/** The engine OS is also Linux for BSD, Git Bash and WSL. The picker
 * represents the computer on the desk, independent of the engine. */
export const computers = {
  linux: 'Linux · Ubuntu', macos: 'macOS', windows: 'Windows',
  arch: 'Arch Linux', fedora: 'Fedora', alpine: 'Alpine Linux',
  freebsd: 'FreeBSD', openbsd: 'OpenBSD',
};
export type Computer = keyof typeof computers;
export function computerOf(p: Profile): Computer {
  switch(p.unix){
    case 'tcsh': return 'freebsd';
    case 'freebsd': case 'openbsd': case 'arch': case 'fedora': case 'alpine': return p.unix;
    default: return p.hostOs ?? p.os;
  }
}
export function terminalsFor(host: Computer) {
  return PROFILES.filter(p=>p.status==='ready' && computerOf(p)===host).sort((a,b)=>a.rank-b.rank);
}

export function linkedProfile(search: string) {
  const query=new URLSearchParams(search);
  const id=query.get('lesson')==='linux:m1.l1'?'gnome':query.get('profile');
  return PROFILES.find(p=>p.id===id && p.status==='ready');
}
