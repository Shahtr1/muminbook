import { GoEye, GoEyeClosed } from 'react-icons/go';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const XEyeIcon = ({ show }) => {
  const { icon } = useSemanticColors();
  const iconColor = icon.muted;

  return show ? <GoEyeClosed color={iconColor} /> : <GoEye color={iconColor} />;
};
