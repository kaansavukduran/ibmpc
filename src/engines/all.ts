// Every engine, loaded at once: for the tests (and for tools that need all the shells)
import { E } from './index';
import * as win from './win';
import * as fish from './fish';
import * as nu from './nu';
import * as tcsh from './tcsh';

Object.assign(E, { win, fish, nu, tcsh });
