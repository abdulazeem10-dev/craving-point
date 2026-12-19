import { TextInput, View } from 'react-native';

import { colors, fonts, radius, themedStyles } from '../../theme';
import { SHARE_LABEL, shareText } from '../../utils/share';
import { AppButton } from '../AppButton';
import { PopCard } from '../PopCard';
import { Txt } from '../Txt';

export interface Secret {
  title: string;
  /** Who or what it is for. */
  lines: string[];
  /** "Temporary password" or "Activation code". */
  label: string;
  value: string;
  note: string;
  /** Sent by the share button. */
  message: string;
}

/** A password or code the server shows only once. */
export function SecretCard({ secret, onClose }: { secret: Secret; onClose: () => void }) {
  return (
    <PopCard modal onDismiss={onClose} maxWidth={420}>
      {(close) => (
        <View style={styles.body}>
          <Txt size={18} weight="semibold">
            {secret.title}
          </Txt>
          <View>
            {secret.lines.map((l) => (
              <Txt key={l} size={14} selectable>
                {l}
              </Txt>
            ))}
          </View>
          <View style={styles.box}>
            <Txt size={12} color={colors.muted}>
              {secret.label} · shown only once
            </Txt>
            <TextInput value={secret.value} readOnly selectTextOnFocus accessibilityLabel={secret.label} style={styles.value} />
          </View>
          <Txt size={13} color={colors.muted}>
            {secret.note}
          </Txt>
          <AppButton label={SHARE_LABEL} variant="outline" onPress={() => void shareText(secret.message)} height={50} />
          <AppButton label="Done" onPress={() => close(onClose)} height={50} />
        </View>
      )}
    </PopCard>
  );
}

const styles = themedStyles(() => ({
  body: {
    padding: 20,
    gap: 12,
  },
  box: {
    padding: 12,
    borderRadius: radius.button,
    backgroundColor: colors.bg,
  },
  value: {
    fontFamily: fonts.bold,
    fontSize: 20,
    letterSpacing: 1,
    color: colors.ink,
    padding: 0,
  },
}));
