import { Text } from '@chakra-ui/react';
import { PolicyPage, PolicySection } from './PolicyPage';

export function Terms() {
  return (
    <PolicyPage title="Terms & Acceptable Use">
      <PolicySection title="Your account">
        <Text>
          Use an email address you can access, keep your sign-in details secure,
          and use Muminbook only through accounts you are authorized to use. You
          are responsible for the content you create, store, or link to from
          your account.
        </Text>
      </PolicySection>
      <PolicySection title="Workspace limits">
        <Text>
          Administrators can adjust limits for open windows, Suhuf tabs,
          document size and lines, file and folder names, copying, and recent
          folders. Lowering these limits does not delete existing files or close
          open tabs. Documents above a new limit must be shortened before they
          can be saved.
        </Text>
      </PolicySection>
      <PolicySection title="Content and conduct">
        <Text>
          Muminbook’s content rules apply to material you store, upload, link
          to, or share, including material you keep unshared. Prohibited
          material includes sexual exploitation, sexually explicit material,
          credible threats, harassment, hate directed at people based on
          identity, malware, fraud, and personal information disclosed without
          permission.
        </Text>
        <Text>
          Use content you have permission to store or share. Attempts to harm
          other users, bypass access controls, or disrupt Muminbook are
          prohibited.
        </Text>
      </PolicySection>
      <PolicySection title="Enforcement and review">
        <Text>
          Authorized administrators may review account information and stored
          content when needed to investigate abuse, enforce these rules, or
          operate the service. Muminbook may restrict access, suspend an
          account, or permanently delete it where appropriate.
        </Text>
        <Text>
          If we suspend your account, we send a notice to your account email
          with the reason and a contact for requesting review.
        </Text>
      </PolicySection>
    </PolicyPage>
  );
}
