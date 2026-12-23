const { withAppBuildGradle } = require('expo/config-plugins');

const marker = '// Craving Point GitHub release signing';
const signingBlock = `
${marker}
if (System.getenv('CRAVING_POINT_RELEASE_SIGNING_REQUIRED') == 'true') {
    def keyPath = System.getenv('CRAVING_POINT_KEYSTORE_PATH')
    def keyStorePassword = System.getenv('CRAVING_POINT_KEYSTORE_PASSWORD')
    def releaseKeyAlias = System.getenv('CRAVING_POINT_KEY_ALIAS')
    def releaseKeyPassword = System.getenv('CRAVING_POINT_KEY_PASSWORD')
    def version = System.getenv('CRAVING_POINT_VERSION_CODE')
    if (!keyPath || !keyStorePassword || !releaseKeyAlias || !releaseKeyPassword || !version || !file(keyPath).isFile()) {
        throw new GradleException('Release signing configuration is incomplete.')
    }
    android {
        defaultConfig {
            versionCode Integer.parseInt(version)
        }
        signingConfigs {
            githubRelease {
                storeFile file(keyPath)
                storePassword keyStorePassword
                keyAlias releaseKeyAlias
                keyPassword releaseKeyPassword
            }
        }
        buildTypes {
            release {
                signingConfig signingConfigs.githubRelease
            }
        }
    }
}
`;

function appendReleaseSigning(contents) {
  return contents.includes(marker) ? contents : `${contents}\n${signingBlock}`;
}

function withReleaseSigning(config) {
  return withAppBuildGradle(config, mod => {
    if (mod.modResults.language !== 'groovy') throw new Error('Android release signing requires a Groovy Gradle file.');
    mod.modResults.contents = appendReleaseSigning(mod.modResults.contents);
    return mod;
  });
}

module.exports = withReleaseSigning;
module.exports.appendReleaseSigning = appendReleaseSigning;
