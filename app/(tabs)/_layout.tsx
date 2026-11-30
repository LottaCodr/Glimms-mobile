import React, { useCallback } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Touchable } from '@/components/motion'
import { Tabs } from 'expo-router'
import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { Ionicons } from '@expo/vector-icons'
import { Colors, Typography } from '@/theme'

type TabItem = {
  name: string
  label: string
  icon: keyof typeof Ionicons.glyphMap
  iconActive: keyof typeof Ionicons.glyphMap
}

const TAB_ITEMS: TabItem[] = [
  { name: 'home', label: 'Home', icon: 'home-outline', iconActive: 'home' },
  { name: 'closet', label: 'Closet', icon: 'grid-outline', iconActive: 'grid' },
  { name: 'upload', label: 'Scan', icon: 'camera-outline', iconActive: 'camera' },
  { name: 'saved', label: 'Saved', icon: 'heart-outline', iconActive: 'heart' },
  { name: 'profile', label: 'Profile', icon: 'person-outline', iconActive: 'person' },
]

export function GlimmsTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()
  const bottomInset = Math.max(insets.bottom, 8)

  const handleTabPress = useCallback((routeKey: string, routeName: string, focused: boolean) => {
    const event = navigation.emit({ type: 'tabPress', target: routeKey, canPreventDefault: true })
    if (!focused && !event.defaultPrevented) {
      void Haptics.selectionAsync().catch(() => {})
      navigation.navigate(routeName)
    }
  }, [navigation])

  return (
    <View style={[styles.wrapper, { paddingBottom: bottomInset }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const tab = TAB_ITEMS[index]
          if (!tab) return null
          const focused = state.index === index
          const color = focused ? Colors.gold : Colors.mid

          return (
            <Touchable
              key={route.key}
              onPress={() => handleTabPress(route.key, route.name, focused)}
              activeOpacity={0.72}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tab.label}
              style={styles.tab}
            >
              <Ionicons name={focused ? tab.iconActive : tab.icon} size={22} color={color} />
              <Text style={[styles.label, { color }]}>{tab.label}</Text>
            </Touchable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  bar: {
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 4,
  },
  tab: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: {
    fontFamily: Typography.sans,
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
})

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <GlimmsTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="closet" options={{ title: 'Closet' }} />
      <Tabs.Screen name="upload" options={{ title: 'Scan' }} />
      <Tabs.Screen name="saved" options={{ title: 'Saved' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  )
}
