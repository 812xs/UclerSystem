import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getPartFile, listPartFiles } from '../services/api';
import { colors, font, radius, space } from '../theme';
import Icon from './Icon';
import { Button, Card } from './ui';

const jpg = (b64) => `data:image/jpeg;base64,${b64}`;
const cache = new Map(); // dosya id -> data URI (son 12 sayfa)

async function loadImage(id) {
    if (cache.has(id)) return { uri: cache.get(id) };
    const { data, error } = await getPartFile(id);
    if (error) return { error };
    cache.set(id, jpg(data.data));
    if (cache.size > 12) cache.delete(cache.keys().next().value);
    return { uri: cache.get(id) };
}

function useImage(id) {
    const [state, setState] = useState({});
    useEffect(() => {
        let alive = true;
        setState({});
        if (id) loadImage(id).then((r) => { if (alive) setState(r); });
        return () => { alive = false; };
    }, [id]);
    return state;
}

const caption = (f) => `${f.name}${f.page > 1 ? ` · sayfa ${f.page}` : ''}`;

/** İki parmakla yakınlaştırma, sürükleme ve çift dokunuş. */
function Zoomable({ uri, width, height }) {
    const scale = useRef(new Animated.Value(1)).current;
    const pan = useRef(new Animated.ValueXY()).current;
    const s = useRef({ scale: 1, x: 0, y: 0, start: null, dist: 0, tap: 0 });
    const size = useRef({ width, height });
    size.current = { width, height };

    const apply = (k, x, y) => {
        const c = s.current;
        c.scale = Math.min(6, Math.max(1, k));
        const mx = (size.current.width * (c.scale - 1)) / 2;
        const my = (size.current.height * (c.scale - 1)) / 2;
        c.x = Math.min(mx, Math.max(-mx, x));
        c.y = Math.min(my, Math.max(-my, y));
        scale.setValue(c.scale);
        pan.setValue({ x: c.x, y: c.y });
    };

    const responder = useRef(PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => { s.current.start = null; s.current.dist = 0; },
        onPanResponderMove: (e, g) => {
            const c = s.current;
            const t = e.nativeEvent.touches;
            if (t.length >= 2) {
                const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
                if (!c.dist) { c.dist = d; c.startScale = c.scale; }
                apply(c.startScale * (d / c.dist), c.x, c.y);
                c.start = null;
            } else {
                c.dist = 0;
                if (!c.start) c.start = { x: c.x - g.dx, y: c.y - g.dy };
                apply(c.scale, c.start.x + g.dx, c.start.y + g.dy);
            }
        },
        onPanResponderRelease: (_e, g) => {
            if (Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6) return;
            const now = Date.now();
            if (now - s.current.tap < 300) apply(s.current.scale > 1 ? 1 : 2.8, 0, 0);
            s.current.tap = now;
        },
        onPanResponderTerminationRequest: () => false,
    })).current;

    return (
        <View style={{ width, height, overflow: 'hidden' }} {...responder.panHandlers}>
            <Animated.Image source={{ uri }} resizeMode="contain"
                style={{ width, height, transform: [{ translateX: pan.x }, { translateY: pan.y }, { scale }] }} />
        </View>
    );
}

function Viewer({ files, index, onIndex, onClose }) {
    const insets = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();
    const file = files[index];
    const { uri, error } = useImage(file?.id);
    const area = height - insets.top - insets.bottom - 120;
    return (
        <Modal visible animationType="fade" onRequestClose={onClose}>
            <View style={[styles.viewer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
                <View style={styles.viewerHead}>
                    <Text style={[styles.viewerTitle, { flex: 1 }]} numberOfLines={1}>{caption(file)}</Text>
                    <Pressable onPress={onClose} hitSlop={12} style={styles.round}><Icon name="x" size={22} color={colors.white} /></Pressable>
                </View>
                <View style={{ height: area, justifyContent: 'center', alignItems: 'center' }}>
                    {uri ? <Zoomable key={file.id} uri={uri} width={width} height={area} />
                        : error ? <Text style={styles.viewerTitle}>{error}</Text> : <ActivityIndicator color={colors.white} size="large" />}
                </View>
                <View style={styles.viewerFoot}>
                    <Pressable onPress={() => onIndex(index - 1)} disabled={index === 0} style={[styles.round, index === 0 && { opacity: 0.3 }]}><Icon name="chevronLeft" size={24} color={colors.white} /></Pressable>
                    <Text style={styles.viewerTitle}>{index + 1} / {files.length}</Text>
                    <Pressable onPress={() => onIndex(index + 1)} disabled={index === files.length - 1} style={[styles.round, index === files.length - 1 && { opacity: 0.3 }]}><Icon name="chevronRight" size={24} color={colors.white} /></Pressable>
                </View>
            </View>
        </Modal>
    );
}

function useFiles(partId) {
    const [state, setState] = useState({ files: null, error: '' });
    const load = useCallback(async () => {
        const { data, error } = await listPartFiles(partId);
        setState({ files: data || [], error: error || '' });
    }, [partId]);
    useEffect(() => { load(); }, [load]);
    return { ...state, reload: load };
}

/** Parçanın resimleri: önizleme, küçük görseller ve tam ekran inceleme. */
export function PartImages({ partId }) {
    const { files, error, reload } = useFiles(partId);
    const [current, setCurrent] = useState(0);
    const [open, setOpen] = useState(false);
    const file = files?.[current];
    const { uri } = useImage(file?.id);

    if (!files) return <Card><ActivityIndicator color={colors.primary} /></Card>;
    if (error) return <Card onPress={reload}><Text style={font.small}>Resimler yüklenemedi: {error} (tekrar denemek için dokunun)</Text></Card>;
    if (!files.length) return <Card><Text style={font.small}>Bu parça için resim eklenmemiş.</Text></Card>;

    return (
        <Card>
            <Pressable onPress={() => setOpen(true)} style={styles.preview}>
                {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="contain" /> : <ActivityIndicator color={colors.primary} />}
            </Pressable>
            <Text style={[font.small, { marginTop: 8 }]} numberOfLines={1}>{caption(file)}</Text>
            {files.length > 1 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 8 }}>
                    {files.map((f, i) => (
                        <Pressable key={f.id} onPress={() => setCurrent(i)} style={[styles.thumb, i === current && styles.thumbOn]}>
                            <Image source={{ uri: jpg(f.thumb) }} style={styles.thumbImg} resizeMode="contain" />
                        </Pressable>
                    ))}
                </ScrollView>
            ) : null}
            <Button title={`Resmi İncele (${files.length})`} icon="image" variant="soft" small onPress={() => setOpen(true)} style={{ marginTop: space.md }} />
            {open ? <Viewer files={files} index={current} onIndex={setCurrent} onClose={() => setOpen(false)} /> : null}
        </Card>
    );
}

/** Liste satırlarındaki resim düğmesi: doğrudan tam ekran görüntüleyici. */
export function PartImageButton({ partId }) {
    const [files, setFiles] = useState(null);
    const [index, setIndex] = useState(0);
    const [busy, setBusy] = useState(false);
    const openViewer = async () => {
        setBusy(true);
        const { data } = await listPartFiles(partId);
        setBusy(false);
        if (data?.length) { setIndex(0); setFiles(data); }
    };
    return (
        <>
            <Pressable onPress={openViewer} hitSlop={8} style={styles.iconBtn} accessibilityLabel="Parça resmini incele">
                {busy ? <ActivityIndicator size="small" color={colors.primary} /> : <Icon name="image" size={20} color={colors.primary} />}
            </Pressable>
            {files ? <Viewer files={files} index={index} onIndex={setIndex} onClose={() => setFiles(null)} /> : null}
        </>
    );
}

const styles = StyleSheet.create({
    preview: { height: 240, backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    thumb: { width: 64, height: 52, borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, padding: 2 },
    thumbOn: { borderColor: colors.primary },
    thumbImg: { width: '100%', height: '100%' },
    iconBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    viewer: { flex: 1, backgroundColor: '#0B1220' },
    viewerHead: { height: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.lg },
    viewerFoot: { height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 },
    viewerTitle: { color: colors.white, fontWeight: '700', flexShrink: 1 },
    round: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
});
