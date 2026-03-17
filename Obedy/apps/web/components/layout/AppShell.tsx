"use client";

import * as React from "react";
import { Header } from "./Header";
import { BottomNavigation } from "./BottomNavigation";
import type { AppScreen } from "./BottomNavigation";
import { SafeAreaContainer } from "./SafeAreaContainer";

export interface AppShellProps {
  title: string;
  screen: AppScreen;
  backHref?: string;
  children: React.ReactNode;
  headerRight?: React.ReactNode;
  className?: string;
}

export function AppShell({
  title,
  screen,
  backHref,
  children,
  headerRight,
  className,
}: AppShellProps) {
  return (
    <div className={className}>
      <Header title={title} backHref={backHref}>
        {headerRight}
      </Header>
      <SafeAreaContainer>{children}</SafeAreaContainer>
      <BottomNavigation active={screen} />
    </div>
  );
}
