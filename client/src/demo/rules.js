import { PGlite } from '@electric-sql/pglite';
import initial from '../../supabase/migrations/0001_initial.sql?raw';
import fairPlay from '../../supabase/migrations/0002_fair_play.sql?raw';
import campusNow from '../../supabase/migrations/0003_campus_now.sql?raw';
import fixes from '../../supabase/migrations/0004_fixes.sql?raw';
import names from '../../supabase/migrations/0005_invisible_names.sql?raw';
import { createDatabase } from './database';

/** A new, empty CampusArena in this browser, with the rules of the live site. */
export const openRules = () => createDatabase(PGlite, [initial, fairPlay, campusNow, fixes, names]);
