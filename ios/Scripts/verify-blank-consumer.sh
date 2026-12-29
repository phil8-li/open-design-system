#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${1:-$SCRIPT_DIR/../..}" && pwd)"

if [[ ! -f "$REPO_ROOT/Package.swift" ]]; then
  echo "ERROR: Package.swift not found at $REPO_ROOT" >&2
  exit 1
fi

echo "==> Inspecting MobileUI package manifest"
MANIFEST_JSON="$(swift package --package-path "$REPO_ROOT" describe --type json)"
MANIFEST_JSON="$MANIFEST_JSON" python3 - <<'PY'
import json, os, sys

data = json.loads(os.environ["MANIFEST_JSON"])
name = data.get("name")
if name != "MobileUI":
    sys.exit(f"ERROR: expected package name 'MobileUI', got {name!r}")

deps = data.get("dependencies", [])
if deps:
    sys.exit(f"ERROR: MobileUI must have zero external dependencies, found: {deps}")

products = {p.get("name") for p in data.get("products", [])}
if "MobileUI" not in products:
    sys.exit(f"ERROR: public library product 'MobileUI' missing (found {sorted(products)})")

print(f"OK: manifest name={name}, products={sorted(products)}, dependencies=0")
PY

WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/mobileui-blank-consumer.XXXXXX")"
trap 'rm -rf "$WORK_DIR"' EXIT

CONSUMER_DIR="$WORK_DIR/BlankConsumer"
mkdir -p "$CONSUMER_DIR/Sources/BlankConsumer" "$CONSUMER_DIR/Tests/BlankConsumerTests"

REPO_ROOT="$REPO_ROOT" CONSUMER_DIR="$CONSUMER_DIR" python3 - <<'PY'
import json, os, pathlib

repo_root = os.path.realpath(os.environ["REPO_ROOT"])
consumer_dir = pathlib.Path(os.environ["CONSUMER_DIR"])

package_swift = f"""// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "BlankConsumer",
    platforms: [.iOS(.v18)],
    products: [
        .library(name: "BlankConsumer", targets: ["BlankConsumer"]),
    ],
    dependencies: [
        .package(path: {json.dumps(repo_root)}),
    ],
    targets: [
        .target(
            name: "BlankConsumer",
            dependencies: [
                .product(name: "MobileUI", package: {json.dumps(os.path.basename(repo_root).lower())}),
            ]
        ),
        .testTarget(
            name: "BlankConsumerTests",
            dependencies: ["BlankConsumer"]
        ),
    ],
    swiftLanguageModes: [.v6]
)
"""

consumer_swift = """import Foundation
import MobileUI

public enum BlankConsumerProbe {
    public static func verifyCore() -> Bool {
        let idA = MobileDestinationID(scope: "s1", namespace: "fixed", value: "home")
        let idB = MobileDestinationID(scope: "s2", namespace: "fixed", value: "home")
        guard idA != idB else { return false }

        let dest = MobileDestination(
            id: idA,
            label: "Home",
            icon: .symbols("house", "house.fill")
        )
        guard MobileDestinationValidator.issues(in: [dest]).isEmpty else { return false }

        let compact = MobileLayoutDecision(containerWidth: 390, isAccessibilitySize: false)
        let wide = MobileLayoutDecision(containerWidth: 900, isAccessibilitySize: false)
        guard compact.mode == .drawer && wide.mode == .fixedSidebar else { return false }

        var handoff = TitleHandoffState()
        handoff.update(
            documentKey: "doc-1",
            metrics: TitleHandoffMetrics(documentKey: "doc-1", titleLastLineMaxY: 80, viewportTop: 88)
        )
        guard handoff.showsCompactTitle else { return false }

        let tokenColor = DesignTokens.color.backgroundCanvas.semantic
        guard tokenColor.light.alpha >= 0 else { return false }

        return true
    }

    @MainActor
    public static func verifyToastController() -> Bool {
        let controller = MobileToastController()
        controller.setActiveScope("s1")
        let toastID = UUID()
        controller.show(MobileToast(id: toastID, kind: .info, message: "Saved", scopeKey: "s1"))
        let shown = controller.current?.id == toastID
        controller.setActiveScope("s2")
        let cleared = controller.current == nil
        return shown && cleared
    }
}

#if canImport(UIKit)
import SwiftUI

public struct BlankConsumerView: View {
    @State private var controller = MobileToastController()

    public init() {}

    public var body: some View {
        let id = MobileDestinationID(scope: "s1", namespace: "fixed", value: "home")
        let destinations = [
            MobileDestination(id: id, label: "Home", icon: .symbols("house", "house.fill"))
        ]
        AdaptiveNavigationShell(
            destinations: destinations,
            selection: id,
            hasSystemBack: false,
            onSelect: { _ in true }
        ) { openSidebar in
            MobileNavigationContainer(
                title: "Home",
                documentKey: "home",
                leading: .root(openSidebar: openSidebar)
            ) {
                Text("Blank Consumer")
                    .foregroundStyle(DesignTokens.color.textIconPrimary.semantic.color)
            }
        }
        .mobileToast(controller)
    }
}
#endif
"""

test_swift = """import XCTest
@testable import BlankConsumer

final class BlankConsumerTests: XCTestCase {
    func testCoreProbe() {
        XCTAssertTrue(BlankConsumerProbe.verifyCore())
    }

    @MainActor
    func testToastControllerProbe() {
        XCTAssertTrue(BlankConsumerProbe.verifyToastController())
    }
}
"""

(consumer_dir / "Package.swift").write_text(package_swift, encoding="utf-8")
(consumer_dir / "Sources/BlankConsumer/Consumer.swift").write_text(consumer_swift, encoding="utf-8")
(consumer_dir / "Tests/BlankConsumerTests/BlankConsumerTests.swift").write_text(test_swift, encoding="utf-8")
PY

echo "==> Inspecting blank consumer manifest"
CONSUMER_JSON="$(swift package --package-path "$CONSUMER_DIR" describe --type json)"
CONSUMER_JSON="$CONSUMER_JSON" python3 - <<'PY'
import json, os, sys

data = json.loads(os.environ["CONSUMER_JSON"])
deps = data.get("dependencies", [])
if len(deps) != 1:
    sys.exit(f"ERROR: expected exactly 1 dependency in blank consumer, got {len(deps)}")
print("OK: blank consumer declares exactly 1 dependency (MobileUI)")
PY

UNAME_S="$(uname -s)"
if [[ "$UNAME_S" == "Darwin" ]]; then
  (
    cd "$CONSUMER_DIR"
    # A generic iOS Simulator build compiles both simulator architectures. When a concrete
    # simulator destination is set, run the universal build only when MOBILEUI_UNIVERSAL_BUILD=1
    # (CI enables it on pushes to main). Pull requests compile and test the runner architecture
    # in one pass, so an issue unique to the other simulator architecture is caught on main.
    # Local invocations without IOS_SIMULATOR_DESTINATION keep the universal build unchanged.
    if [[ -z "${IOS_SIMULATOR_DESTINATION:-}" || "${MOBILEUI_UNIVERSAL_BUILD:-0}" == "1" ]]; then
      echo "==> Building BlankConsumer for generic iOS Simulator via xcodebuild"
      xcodebuild build \
        -scheme BlankConsumer \
        -destination "generic/platform=iOS Simulator" \
        -derivedDataPath "$WORK_DIR/DerivedData" \
        CODE_SIGNING_REQUIRED=NO \
        DEVELOPMENT_TEAM="" \
        -quiet
    fi
    if [[ -n "${IOS_SIMULATOR_DESTINATION:-}" ]]; then
      echo "==> Running BlankConsumerTests on $IOS_SIMULATOR_DESTINATION"
      xcodebuild test \
        -scheme BlankConsumer \
        -destination "$IOS_SIMULATOR_DESTINATION" \
        -derivedDataPath "$WORK_DIR/DerivedData" \
        -parallel-testing-enabled NO \
        CODE_SIGNING_REQUIRED=NO \
        DEVELOPMENT_TEAM="" \
        -quiet
    fi
  )
else
  echo "==> Building and testing BlankConsumer via swift test ($UNAME_S)"
  swift test --package-path "$CONSUMER_DIR"
fi

echo "OK: MobileUI blank consumer verification passed."
