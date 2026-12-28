---
title: 알려진 한계
sidebar_position: 9
sidebar_label: 알려진 한계
description: 아직 안 되는 것
---

# 알려진 한계

## 컴퓨터

- macOS에서는 Apple 실리콘, macOS 15 이상, 중첩 가상화 지원이 필요합니다. Apple은 M3 이상에서 중첩 가상화를 지원한다고 안내합니다.
- 리눅스에서는 x86_64 또는 arm64와 `/dev/kvm`이 필요합니다.
- Windows에서는 x64, WSL2, 하드웨어 가상화가 필요합니다.
- 앱이 처음 켜질 때 컴퓨터를 확인합니다.

## 미리 보기

- 리눅스용 앱(`.deb`, `.rpm`)과 Windows용 앱은 아직 미리 보기입니다.
- macOS용 앱은 미리 보기가 아닙니다.
- 리눅스의 `firecrab` 명령과 서비스는 미리 보기가 아닙니다.
- Windows용 앱과 리눅스용 창은 이번 릴리스에서 실제 컴퓨터로 시험하지 않았습니다.
- 리눅스 데스크톱에 따라 트레이를 보이려면 확장 기능이 필요합니다. 아이콘이 없으면 창에서 같은 일을 합니다.

## 리눅스 앱

- 리눅스 컴퓨터에서는 X11이나 Wayland 데스크톱에 로그인해야 합니다.
- 샌드박스 안에서 X11이 필요한 앱은 열 수 없습니다.
- 입력기 지원은 앱마다 다릅니다. Wayland의 `text-input-v3`를 지원하는 앱에서는 한글 등을 조합할 수 있습니다. [입력과 창의 한계](./linux-apps.mdx#limits)를 확인합니다.

## AI 에이전트

- Alpine에서는 Antigravity, Cursor, Kimi 에이전트를 실행할 수 없습니다.
- 일부 에이전트는 묻지 않고 파일을 읽거나 명령을 실행합니다. [컨트롤 범위](./ai.mdx#permissions)에서 이런 작업에 점이 표시됩니다.

## 폴더와 터미널

- 이 컴퓨터와 샌드박스가 함께 쓰는 폴더는 아직 없습니다.
- [앱 안의 터미널](./screens.mdx#terminal-tabs)은 샌드박스마다 8개까지 열 수 있습니다. 다른 컴퓨터의 샌드박스는 터미널 앱에서 엽니다.
- `firecrab shell`은 macOS에서만 씁니다. Ubuntu 샌드박스만 새로 만듭니다.
- `firecrab shell`이 만든 샌드박스에서는 systemd가 돌지 않습니다. `systemctl`이 동작하지 않습니다.

## Apple의 확인

Apple의 확인을 받지 않은 빌드는 macOS가 처음 열기를 막습니다.
여는 방법은 [처음 시작하기](./start.mdx#unsigned)에 있습니다.
