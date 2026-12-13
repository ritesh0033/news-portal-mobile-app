import { InfoDocument } from '@/components/layout/InfoDocument';
import { useT } from '@/i18n';

export default function PrivacyPolicyScreen() {
  const t = useT();
  return (
    <InfoDocument
      title={t('privacyPolicy')}
      intro={t('privacyIntro')}
      sections={[
        { title: t('privacyLocationTitle'), body: t('privacyLocationBody') },
        { title: t('privacyAccountTitle'), body: t('privacyAccountBody') },
        { title: t('privacyStorageTitle'), body: t('privacyStorageBody') },
      ]}
    />
  );
}
