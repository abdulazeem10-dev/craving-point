/**
 * Expo config plugin to fix react-native-bluetooth-escpos-printer
 * compatibility with modern Gradle / React Native 0.73+.
 *
 * The library ships a build.gradle that uses:
 *   - compileSdkVersion 27 (too old)
 *   - jcenter() (deprecated/offline)
 * This plugin patches those values after prebuild generates the android/ folder.
 */
const { withDangerousMod } = require('@expo/config-plugins');
const path = require('path');
const fs = require('fs');

/** @type {import('@expo/config-plugins').ConfigPlugin} */
const withBluetoothPrinter = (config) =>
  withDangerousMod(config, [
    'android',
    async (cfg) => {
      const root = cfg.modRequest.projectRoot;
      const gradle = path.join(
        root,
        'node_modules',
        'react-native-bluetooth-escpos-printer',
        'android',
        'build.gradle'
      );

      if (!fs.existsSync(gradle)) return cfg;

      let src = fs.readFileSync(gradle, 'utf8');

      // Replace old SDK versions
      src = src.replace(/compileSdkVersion\s+\d+/g, 'compileSdkVersion 34');
      src = src.replace(/targetSdkVersion\s+\d+/g, 'targetSdkVersion 34');
      src = src.replace(/buildToolsVersion\s+"[^"]+"/g, '');

      // Replace deprecated jcenter() with mavenCentral()
      src = src.replace(/jcenter\s*\{[^}]*\}/g, 'mavenCentral()');
      src = src.replace(/jcenter\(\)/g, 'mavenCentral()');

      // Replace old classpath
      src = src.replace(
        /classpath 'com\.android\.tools\.build:gradle:[^']+'/g,
        "classpath 'com.android.tools.build:gradle:8.1.0'"
      );

      fs.writeFileSync(gradle, src);
      return cfg;
    },
  ]);

module.exports = withBluetoothPrinter;
