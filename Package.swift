// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "MobileUI",
    platforms: [.iOS(.v18)],
    products: [
        .library(name: "MobileUI", targets: ["MobileUI"]),
        .library(name: "DesignTokens", targets: ["DesignTokens"]),
    ],
    targets: [
        .target(
            name: "DesignTokens",
            path: "tokens",
            exclude: ["dtcg", "index.d.ts", "index.js", "tokens.json", "tokens.ts"],
            sources: ["DesignTokens.swift"]
        ),
        .target(name: "MobileUICore", dependencies: ["DesignTokens"], path: "ios/Sources/MobileUICore"),
        .target(name: "MobileUI", dependencies: ["DesignTokens", "MobileUICore"], path: "ios/Sources/MobileUI"),
        .testTarget(name: "MobileUICoreTests", dependencies: ["MobileUICore"], path: "ios/Tests/MobileUICoreTests"),
        .testTarget(name: "MobileUITests", dependencies: ["MobileUI"], path: "ios/Tests/MobileUITests"),
        .testTarget(name: "ToastTests", dependencies: ["MobileUI"], path: "ios/Tests/ToastTests"),
    ],
    swiftLanguageModes: [.v6]
)
