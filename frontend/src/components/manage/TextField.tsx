import { useState } from 'react';
import { Platform, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';

import { colors, fonts, radius, themedStyles } from '../../theme';
import { Icon, type IconName } from '../Icon';
import { Txt } from '../Txt';

interface Props extends Omit<TextInputProps, 'style' | 'onFocus' | 'onBlur'> {
  label: string;
  /** Hides the label on screen (it is still read out), e.g. for a search box. */
  hideLabel?: boolean;
  optional?: boolean;
  icon?: IconName;
  /** Drawn before the text, e.g. ₹. */
  prefix?: string;
  error?: string | null;
  style?: StyleProp<ViewStyle>;
}

/** Labelled input in a white box that turns red while it is being typed in. */
export function TextField({ label, hideLabel, optional, icon, prefix, error, style, ...input }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.field, style]}>
      {hideLabel ? null : (
        <Txt size={13} weight="semibold" numberOfLines={1}>
          {label}
          {optional ? (
            <Txt size={13} color={colors.faint}>
              {' '}
              · optional
            </Txt>
          ) : null}
        </Txt>
      )}
      <View style={[styles.box, (focused || error) && styles.boxActive]}>
        {icon ? <Icon name={icon} size={20} color={focused ? colors.red : colors.muted} /> : null}
        {prefix ? (
          <Txt size={16} color={colors.muted}>
            {prefix}
          </Txt>
        ) : null}
        <TextInput
          placeholderTextColor={colors.faint}
          accessibilityLabel={label}
          autoComplete="off"
          {...input}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.input}
        />
      </View>
      {error ? (
        <Txt size={12} weight="medium" color={colors.red}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() => ({
  field: {
    gap: 6,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 50,
    paddingHorizontal: 12,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  boxActive: {
    borderColor: colors.red,
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.ink,
    paddingVertical: 0,
    paddingHorizontal: 0,
    // The box shows focus in red; no extra browser ring.
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null),
  },
}));
