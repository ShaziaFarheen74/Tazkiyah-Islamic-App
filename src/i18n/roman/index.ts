/* Every roman dictionary, merged. Each part belongs to one area of the app. */
import common from './common';
import shell from './shell';
import settings from './settings';
import ibadah from './ibadah';
import reflect from './reflect';
import grow from './grow';
import content from './content';
import library from './library';
import scripture from './scripture';

export const ROMAN: Record<string, string> = { ...common, ...shell, ...settings, ...ibadah, ...reflect, ...grow, ...content, ...library, ...scripture };
