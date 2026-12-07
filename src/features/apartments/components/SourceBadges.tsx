import { Badge } from '@/components/ui/badge';
import type { Apartment } from '@/domain/apartment';

export function SourceBadges({ apartment: a }: { apartment: Apartment }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="outline" className="uppercase">
        {a.source}
      </Badge>
      {a.isTop && <Badge variant="destructive">TOP</Badge>}
      {a.district && <Badge variant="secondary">{a.district}</Badge>}
    </div>
  );
}
