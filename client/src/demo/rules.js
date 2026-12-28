import { PGlite } from '@electric-sql/pglite';
import initial from '../../supabase/migrations/0001_initial.sql?raw';
import fairPlay from '../../supabase/migrations/0002_fair_play.sql?raw';
import campusNow from '../../supabase/migrations/0003_campus_now.sql?raw';
import { createDatabase } from './database';

/** A new, empty CampusArena in this browser, with the rules of the live site. */
export const openRules = () => createDatabase(PGlite, [initial, fairPlay, campusNow]);
