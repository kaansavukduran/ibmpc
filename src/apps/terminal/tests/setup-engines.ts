// the app loads the shells and the lessons of a path when it needs them; the tests use all of them
import '../src/engines/all';
import { loadAllLessons } from '../src/lessons/curriculum';

await loadAllLessons();
