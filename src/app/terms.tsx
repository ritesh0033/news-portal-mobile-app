import { InfoDocument } from '@/components/layout/InfoDocument';
import { useT } from '@/i18n';

export default function TermsOfUseScreen() {
  const t = useT();
  return (
    <InfoDocument
      title={t('termsOfUse')}
      intro={t('termsIntro')}
      sections={[
        { title: t('termsContentTitle'), body: t('termsContentBody') },
        { title: t('termsCommunityTitle'), body: t('termsCommunityBody') },
        { title: t('termsServiceTitle'), body: t('termsServiceBody') },
      ]}
    />
  );
}
