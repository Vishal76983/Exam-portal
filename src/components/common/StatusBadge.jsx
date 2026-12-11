import { getBadgeVariant } from '../../utils/formatters.js';

export default function StatusBadge({ status }) {
  return <span className={`badge ${getBadgeVariant(status)}`}>{status}</span>;
}
