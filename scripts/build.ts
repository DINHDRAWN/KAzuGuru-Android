/**
 * Builds the Android app: `npm run build`.
 *
 * Builds the web app in the main project (KAZUGURU_DIR, default ../kazuguru-v8/kazuguru), copies
 * it into the Android project (Capacitor), and builds a debug app file with Gradle, using the Java
 * and the SDK that Android Studio installs. The file is copied to dist/KAzuGuru.apk (not in git),
 * ready to install on the phone.
 */
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const windows = process.platform === 'win32';
const home = process.env.LOCALAPPDATA ?? process.env.HOME ?? '';

function firstExisting(paths: (string | undefined)[]): string | null {
  return paths.find((p): p is string => Boolean(p && existsSync(p))) ?? null;
}

const sdk = firstExisting([
  process.env.ANDROID_HOME,
  process.env.ANDROID_SDK_ROOT,
  windows ? join(home, 'Android', 'Sdk') : join(home, 'Android', 'Sdk'),
  join(home, 'Library', 'Android', 'sdk'),
]);
const java = firstExisting([
  process.env.JAVA_HOME,
  'C:\\Program Files\\Android\\Android Studio\\jbr',
  join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Android Studio', 'jbr'),
  '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
  '/opt/android-studio/jbr',
]);
if (!sdk || !java) {
  console.error(
    `${!sdk ? 'The Android SDK was not found. ' : ''}${!java ? 'Java (from Android Studio) was not found. ' : ''}` +
      'Install Android Studio, let it download the standard SDK on its first start, then try again ' +
      '(or set ANDROID_HOME and JAVA_HOME).',
  );
  process.exit(1);
}

const run = (command: string, cwd = '.') =>
  execSync(command, { cwd, stdio: 'inherit', env: { ...process.env, JAVA_HOME: java, ANDROID_HOME: sdk } });

const main = resolve(process.env.KAZUGURU_DIR ?? '../kazuguru-v8/kazuguru');
if (!existsSync(join(main, 'app', 'package.json'))) {
  console.error(`The main KAzuGuru project was not found at ${main}. Set KAZUGURU_DIR to its folder.`);
  process.exit(1);
}

run('npm run build', main);
// The Android app takes the main project's web build (capacitor.config.json, webDir).
const config = JSON.parse(readFileSync('capacitor.config.json', 'utf8')) as { webDir: string };
config.webDir = relative('.', join(main, 'app', 'dist')).replaceAll('\\', '/');
writeFileSync('capacitor.config.json', `${JSON.stringify(config, null, 2)}\n`);
run('npx cap sync android');
// Gradle finds the SDK through this file, which stays on this computer (it is in .gitignore).
writeFileSync('android/local.properties', `sdk.dir=${sdk.replaceAll('\\', '\\\\')}\n`);
// By full path: some Windows shells do not look in the current folder for a bare name.
run(`"${resolve('android', windows ? 'gradlew.bat' : 'gradlew')}" assembleDebug`, 'android');

mkdirSync('dist', { recursive: true });
copyFileSync('android/app/build/outputs/apk/debug/app-debug.apk', 'dist/KAzuGuru.apk');
console.log('\nThe app file is ready: dist/KAzuGuru.apk');
