import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import { Empty, ErrorBox, Loading } from './ui';
import { rpcAuth } from '../lib/api';
import { useLoad } from '../lib/useLoad';

const jpg = (b64) => `data:image/jpeg;base64,${b64}`;
const caption = (f) => `${f.name}${f.page > 1 ? ` · sayfa ${f.page}` : ''}`;

/** Parçaya kayıtlı teknik resimler (salt görüntüleme). */
export default function PartImagesModal({ partId, title, onClose }) {
  const { data, loading, error } = useLoad(() => rpcAuth('me_list_part_files', { p_part_id: partId }), [partId]);
  const [picked, setPicked] = useState(null);
  const [image, setImage] = useState({});
  const [zoom, setZoom] = useState(false);
  const file = data?.find((f) => f.id === picked) || data?.[0];

  useEffect(() => {
    if (!file?.id) return undefined;
    let alive = true;
    setImage({}); setZoom(false);
    rpcAuth('me_get_part_file', { p_file_id: file.id }).then((r) => {
      if (alive) setImage(r.error ? { error: r.error } : { url: jpg(r.data.data) });
    });
    return () => { alive = false; };
  }, [file?.id]);

  return (
    <Modal title={`Parça resmi — ${title}`} onClose={onClose} width={1040}>
      {loading ? <Loading /> : error ? <ErrorBox message={error} /> : !file ? <Empty title="Resim yok" /> : (
        <>
          <div className="draw-view-head"><small>{caption(file)}</small><small>Yakınlaştırmak için resme tıklayın.</small></div>
          <div className={`draw-view${zoom ? ' zoom' : ''}`}>
            {image.url ? <img src={image.url} alt={caption(file)} onClick={() => setZoom((z) => !z)} />
              : image.error ? <p className="form-error">{image.error}</p> : <Loading />}
          </div>
          {data.length > 1 && (
            <div className="draw-saved">
              <div>
                {data.map((f) => (
                  <figure key={f.id}>
                    <button type="button" className={f.id === file.id ? 'on' : ''} onClick={() => setPicked(f.id)}><img src={jpg(f.thumb)} alt={caption(f)} /></button>
                    <figcaption>{caption(f)}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
