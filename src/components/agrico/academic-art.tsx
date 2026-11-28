import Image from 'next/image';

export interface AcademicArtItem {
  id: number;
  slug: string;
  title: string;
  src: string;
  svg: string;
  width: number;
  height: number;
}

export const ACADEMIC_ART_ITEMS: readonly AcademicArtItem[] = [
  { id: 0, slug: 'farm-machinery', title: 'Farm machinery', src: '/images/agrishodh/art/farm-machinery.png', svg: '/images/agrishodh/art/farm-machinery.svg', width: 408, height: 306 },
  { id: 1, slug: 'soil-water', title: 'Soil & water', src: '/images/agrishodh/art/soil-water.png', svg: '/images/agrishodh/art/soil-water.svg', width: 411, height: 284 },
  { id: 2, slug: 'food-processing', title: 'Food processing', src: '/images/agrishodh/art/food-processing.png', svg: '/images/agrishodh/art/food-processing.svg', width: 418, height: 319 },
  { id: 3, slug: 'plant-science', title: 'Plant science & practical study', src: '/images/agrishodh/art/plant-science.png', svg: '/images/agrishodh/art/plant-science.svg', width: 418, height: 396 },
  { id: 4, slug: 'engineering-greenhouse', title: 'Engineering & greenhouse', src: '/images/agrishodh/art/engineering-greenhouse.png', svg: '/images/agrishodh/art/engineering-greenhouse.svg', width: 416, height: 364 },
  { id: 5, slug: 'counselling', title: 'Admission guidance counselling', src: '/images/agrishodh/art/counselling.png', svg: '/images/agrishodh/art/counselling.svg', width: 418, height: 306 },
  { id: 6, slug: 'field-research', title: 'Field research & agronomy', src: '/images/agrishodh/art/field-research.png', svg: '/images/agrishodh/art/field-research.svg', width: 418, height: 394 },
  { id: 7, slug: 'engineering-student', title: 'Engineering practical learning', src: '/images/agrishodh/art/engineering-student.png', svg: '/images/agrishodh/art/engineering-student.svg', width: 418, height: 359 },
  { id: 8, slug: 'agribusiness', title: 'Agribusiness enterprise', src: '/images/agrishodh/art/agribusiness.png', svg: '/images/agrishodh/art/agribusiness.svg', width: 418, height: 353 },
] as const;

export function AcademicArt({
  cell,
  className = '',
  eager = false,
  format = 'png',
}: {
  cell: number;
  className?: string;
  eager?: boolean;
  format?: 'png' | 'svg';
}) {
  const item = ACADEMIC_ART_ITEMS[cell] ?? ACADEMIC_ART_ITEMS[0];
  const src = format === 'svg' ? item.svg : item.src;

  return (
    <span aria-hidden="true" className={'ag-art ' + className}>
      <Image
        src={src}
        alt=""
        width={item.width}
        height={item.height}
        loading={eager ? 'eager' : 'lazy'}
        className="ag-art__image"
        unoptimized={format === 'svg'}
      />
    </span>
  );
}
