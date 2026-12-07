import { useEffect, useState } from 'react';
import { isPhotoRef, photoUrl } from './photos';

export type PhotoState = { status: 'none' } | { status: 'loading' } | { status: 'ready'; url: string } | { status: 'missing' };

/** Resolves "photo:<id>" references; plain URLs are not touched. */
export function usePhotoUrl(src?: string): PhotoState {
  const ref = isPhotoRef(src) ? src : undefined;
  const [state, setState] = useState<{ ref?: string; value: PhotoState }>({ value: { status: 'none' } });

  useEffect(() => {
    if (!ref) return;
    let alive = true;
    void photoUrl(ref).then((url) => alive && setState({ ref, value: url ? { status: 'ready', url } : { status: 'missing' } }));
    return () => {
      alive = false;
    };
  }, [ref]);

  if (!ref) return { status: 'none' };
  return state.ref === ref ? state.value : { status: 'loading' };
}
