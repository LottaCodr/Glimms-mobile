/**
 * Small motion/interaction compatibility layer.
 *
 * The app intentionally keeps screens and controls calm and static. These
 * wrappers preserve the existing component API while avoiding spring, bounce,
 * stagger, pulse, shake, count-up, and confetti effects. Haptics remain opt-in.
 */
import React, { useCallback, useEffect, useRef } from "react";
import {
    GestureResponderEvent,
    Pressable,
    PressableProps,
    StyleProp,
    StyleSheet,
    Text,
    TextProps,
    View,
    ViewStyle,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Colors } from "@/theme";

// Kept as exports for older callers; no animations consume these values.
export const Springs = {
    press: { damping: 22, stiffness: 420, mass: 0.6 },
    release: { damping: 9, stiffness: 260, mass: 0.6 },
    enter: { damping: 14, stiffness: 150, mass: 0.8 },
    fill: { damping: 18, stiffness: 110, mass: 1 },
} as const;
export const STAGGER_MS = 0;

export type HapticKind = "light" | "medium" | "select" | "success" | "warning" | "error";

export function haptic(kind: HapticKind = "light"): void {
    const run = () => {
        switch (kind) {
            case "light": return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            case "medium": return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            case "select": return Haptics.selectionAsync();
            case "success": return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            case "warning": return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            case "error": return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
    };
    try {
        void Promise.resolve(run()).catch(() => {});
    } catch {
        // Haptics are unavailable on some platforms/devices.
    }
}

export type TouchableProps = Omit<PressableProps, "style"> & {
    style?: StyleProp<ViewStyle>;
    activeOpacity?: number;
    /** Retained for source compatibility; press scaling is intentionally disabled. */
    pressedScale?: number;
    haptic?: HapticKind | false;
    /** Retained for source compatibility; entrance staggering is intentionally disabled. */
    enterIndex?: number;
};

export function Touchable({
    style,
    activeOpacity = 0.85,
    haptic: hapticKind = false,
    onPress,
    disabled,
    children,
    ...rest
}: TouchableProps) {
    const handlePress = useCallback((event: GestureResponderEvent) => {
        if (hapticKind) haptic(hapticKind);
        onPress?.(event);
    }, [hapticKind, onPress]);

    return (
        <Pressable
            accessibilityRole="button"
            {...rest}
            disabled={disabled}
            onPress={onPress || hapticKind ? handlePress : undefined}
            style={({ pressed }) => [style, pressed && !disabled ? { opacity: activeOpacity } : null]}
        >
            {children as React.ReactNode}
        </Pressable>
    );
}

type ContainerProps = {
    children: React.ReactNode;
    index?: number;
    delay?: number;
    style?: StyleProp<ViewStyle>;
};

export function Enter({ children, style }: ContainerProps) {
    return <View style={style}>{children}</View>;
}

export function Stagger({ children, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
    return (
        <>
            {React.Children.toArray(children).map((child, index) => (
                <View key={(child as React.ReactElement).key ?? index} style={style}>{child}</View>
            ))}
        </>
    );
}

export function Pop({ children, style }: ContainerProps) {
    return <View style={style}>{children}</View>;
}

type ProgressBarProps = {
    progress: number;
    height?: number;
    color?: string;
    trackColor?: string;
    style?: StyleProp<ViewStyle>;
    accessibilityLabel?: string;
};

export function ProgressBar({
    progress,
    height = 10,
    color = Colors.gold,
    trackColor = "rgba(255,255,255,0.08)",
    style,
    accessibilityLabel = "Progress",
}: ProgressBarProps) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
    return (
        <View
            style={[{ height, borderRadius: height / 2, backgroundColor: trackColor, overflow: "hidden" }, style]}
            accessibilityRole="progressbar"
            accessibilityLabel={accessibilityLabel}
            accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
        >
            <View style={{ height: "100%", width: `${clamped * 100}%`, borderRadius: height / 2, backgroundColor: color }} />
        </View>
    );
}

type CountUpProps = Omit<TextProps, "children"> & {
    value: number;
    durationMs?: number;
    format?: (value: number) => string;
};

export function CountUp({ value, format = (n) => String(Math.round(n)), ...text }: CountUpProps) {
    const target = Number.isFinite(value) ? value : 0;
    return <Text {...text} accessibilityLabel={text.accessibilityLabel ?? format(target)}>{format(target)}</Text>;
}

export function useShake() {
    const shake = useCallback(() => haptic("error"), []);
    return { shakeStyle: {} as ViewStyle, shake };
}

export function Shakeable({ trigger, children, style }: { trigger: unknown; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
    const last = useRef<unknown>(null);
    useEffect(() => {
        if (trigger && trigger !== last.current) haptic("error");
        last.current = trigger;
    }, [trigger]);
    return <View style={style}>{children}</View>;
}

export function Pulse({ children, style }: { children: React.ReactNode; active?: boolean; style?: StyleProp<ViewStyle> }) {
    return <View style={style}>{children}</View>;
}

/** Confetti was decorative only, so the quiet UI renders no burst. */
export function Confetti(_props: { burstKey?: number | string; count?: number }) {
    return null;
}

type CelebrationProps = {
    visible: boolean;
    title: string;
    message?: string;
    emblem?: string;
    onDone?: () => void;
    durationMs?: number;
};

export function Celebration({ visible, title, message, emblem = "✓", onDone, durationMs = 2200 }: CelebrationProps) {
    const done = useRef(onDone);
    useEffect(() => { done.current = onDone; }, [onDone]);
    useEffect(() => {
        if (!visible) return;
        haptic("success");
        const timer = setTimeout(() => done.current?.(), durationMs);
        return () => clearTimeout(timer);
    }, [visible, durationMs]);

    if (!visible) return null;
    return (
        <View style={styles.celebration} accessibilityLiveRegion="polite">
            <Pressable style={styles.celebrationInner} onPress={() => done.current?.()} accessibilityRole="button" accessibilityLabel={`${title}. Tap to continue.`}>
                <View style={styles.badge}><Text style={styles.badgeGlyph}>{emblem}</Text></View>
                <Text style={styles.celebrationTitle}>{title}</Text>
                {!!message && <Text style={styles.celebrationMessage}>{message}</Text>}
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    celebration: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(10,10,10,0.92)", zIndex: 1000, elevation: 1000 },
    celebrationInner: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
    badge: {
        width: 104, height: 104, borderRadius: 52, backgroundColor: Colors.gold,
        alignItems: "center", justifyContent: "center", marginBottom: 24,
    },
    badgeGlyph: { fontSize: 52, color: Colors.black, fontWeight: "800" },
    celebrationTitle: { fontSize: 26, fontWeight: "700", color: Colors.text, textAlign: "center" },
    celebrationMessage: { fontSize: 15, color: Colors.mid, textAlign: "center", marginTop: 10, lineHeight: 22 },
})
