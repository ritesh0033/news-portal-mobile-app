import { Image } from 'expo-image';
import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { NewsImage } from '@/features/news/types';
import { photoSlots, toParagraphs } from '@/lib/article';
import type { Edition } from '@/lib/edition';
import { pick } from '@/lib/format';
import { radius, spacing, useTheme } from '@/theme';

/** Paragraphs with the article's photos spread between them, as on the web. */
export function ArticleBody({
  body,
  images,
  edition,
  onPressImage,
}: {
  body: string;
  images: NewsImage[];
  edition: Edition;
  onPressImage?: (uri: string, caption: string) => void;
}) {
  const { colors } = useTheme();
  const paragraphs = toParagraphs(body);
  const slots = photoSlots(paragraphs.length, images.length);

  const photo = (image: NewsImage) => {
    const caption = pick(image.caption, image.caption_np, edition).trim();
    const img = (
      <Image
        source={image.image}
        style={[styles.image, { backgroundColor: colors.skeleton }]}
        contentFit="cover"
        transition={150}
        accessibilityLabel={caption || undefined}
      />
    );
    return (
      <View key={`photo-${image.id}`} style={styles.figure}>
        {onPressImage ? (
          <Pressable accessibilityRole="imagebutton" onPress={() => onPressImage(image.image, caption)}>
            {img}
          </Pressable>
        ) : (
          img
        )}
        {caption ? (
          <AppText variant="caption" tone="muted" style={styles.caption}>
            {caption}
          </AppText>
        ) : null}
      </View>
    );
  };

  if (paragraphs.length === 0) return <>{images.map(photo)}</>;

  return (
    <View style={styles.wrap}>
      {paragraphs.map((paragraph, i) => (
        <Fragment key={`p-${i}`}>
          <AppText scaled style={styles.paragraph}>
            {paragraph}
          </AppText>
          {images.map((image, k) => (slots[k] === i ? photo(image) : null))}
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  paragraph: { fontSize: 17, lineHeight: 28 },
  figure: { gap: spacing.xs },
  image: { width: '100%', aspectRatio: 3 / 2, borderRadius: radius.sm },
  caption: { textAlign: 'center' },
});
