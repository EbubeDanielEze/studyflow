import { StyleSheet, Text, View } from 'react-native';

type PracticeSectionHeaderProps = {
  title: string;
  caption: string;
  titleColor: string;
  captionColor: string;
};

export default function PracticeSectionHeader({
  title,
  caption,
  titleColor,
  captionColor,
}: PracticeSectionHeaderProps) {
  return (
    <View style={styles.header}>
      <Text style={[styles.title, { color: titleColor }]}>{title}</Text>
      <Text style={[styles.caption, { color: captionColor }]}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  caption: {
    fontSize: 13,
    lineHeight: 20,
  },
});
