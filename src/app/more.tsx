import { Stack } from 'expo-router';
import { MoreContent } from '@/components/layout/MoreContent';
import { useT } from '@/i18n';

export default function MoreScreen() {
  const t = useT();
  return (
    <>
      <Stack.Screen options={{ title: t('tabMore') }} />
      <MoreContent showFooter />
    </>
  );
}
