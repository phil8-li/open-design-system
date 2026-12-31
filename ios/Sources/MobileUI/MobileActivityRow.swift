#if canImport(UIKit)
import DesignTokens
import MobileUICore
import SwiftUI
import UIKit

private typealias Palette = DesignTokens.color
private typealias Metrics = MobileActivityMetrics

/// Avatar content for an activity row person or overlapping pair.
public struct MobileActivityAvatar {
    public let name: String
    public let initials: String?
    public let image: Image?

    public init(name: String, initials: String? = nil, image: Image? = nil) {
        self.name = name
        self.initials = initials
        self.image = image
    }
}

/// Leading 44x44 identity slot for `MobileActivityRow`.
public enum MobileActivityIdentity {
    case person(MobileActivityAvatar)
    case pair(MobileActivityAvatar, MobileActivityAvatar)
    case system(systemImage: String)
}

extension EnvironmentValues {
    /// Overrides automatic size-class detection for wide-screen unread tint bands.
    @Entry public var mobileActivityShowsBands: Bool? = nil
}

/// Fixed-geometry row for notifications and conversations.
///
/// The text start and 18x18 status place stay aligned across single avatars,
/// overlapping pairs, system glyphs, previews, running spinners, unread dots,
/// and short timestamps. Inner `actions` stay sibling controls outside the
/// row open button so targets never nest.
public struct MobileActivityRow<Preview: View, Actions: View>: View {
    private let identity: MobileActivityIdentity
    private let titleText: Text
    private let spokenTitle: String
    private let detail: String?
    private let time: String?
    private let timeLabel: String?
    private let unread: Bool
    private let running: Bool
    private let band: MobileActivityBand?
    private let onOpen: (@MainActor () -> Void)?
    private let preview: Preview
    private let hasPreview: Bool
    private let actions: Actions
    private let hasActions: Bool

    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.mobileActivityShowsBands) private var showsBandsOverride
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.mobileReduceMotionOverride) private var overrideMotion
    @Environment(\.mobileUIStrings) private var strings
    @Environment(\.isEnabled) private var isEnabled

    public init(
        identity: MobileActivityIdentity,
        title: String,
        detail: String? = nil,
        time: String? = nil,
        timeLabel: String? = nil,
        unread: Bool = false,
        running: Bool = false,
        band: MobileActivityBand? = nil,
        onOpen: (@MainActor () -> Void)? = nil,
        @ViewBuilder preview: () -> Preview,
        @ViewBuilder actions: () -> Actions
    ) {
        self.identity = identity
        self.titleText = Text(title)
        self.spokenTitle = title
        self.detail = detail
        self.time = time
        self.timeLabel = timeLabel
        self.unread = unread
        self.running = running
        self.band = band
        self.onOpen = onOpen
        self.preview = preview()
        self.hasPreview = Preview.self != EmptyView.self
        self.actions = actions()
        self.hasActions = Actions.self != EmptyView.self
    }

    /// Accepts an `AttributedString` so a name can be emphasised inside a sentence
    /// without changing font weight between read and unread states.
    public init(
        identity: MobileActivityIdentity,
        attributedTitle: AttributedString,
        detail: String? = nil,
        time: String? = nil,
        timeLabel: String? = nil,
        unread: Bool = false,
        running: Bool = false,
        band: MobileActivityBand? = nil,
        onOpen: (@MainActor () -> Void)? = nil,
        @ViewBuilder preview: () -> Preview,
        @ViewBuilder actions: () -> Actions
    ) {
        self.identity = identity
        self.titleText = Text(attributedTitle)
        self.spokenTitle = String(attributedTitle.characters)
        self.detail = detail
        self.time = time
        self.timeLabel = timeLabel
        self.unread = unread
        self.running = running
        self.band = band
        self.onOpen = onOpen
        self.preview = preview()
        self.hasPreview = Preview.self != EmptyView.self
        self.actions = actions()
        self.hasActions = Actions.self != EmptyView.self
    }

    private var reducedMotion: Bool { overrideMotion ?? reduceMotion }
    private var resolvedBand: MobileActivityBand { band ?? (unread ? .single : .none) }
    private var showsBand: Bool { (showsBandsOverride ?? (sizeClass == .regular)) && resolvedBand != .none }
    private var status: MobileActivityStatus {
        MobileActivityStatus.resolve(running: running, unread: unread, time: time)
    }

    private var restingSurface: Color {
        showsBand ? Palette.backgroundUnseen.semantic.color : Palette.backgroundCanvas.semantic.color
    }

    private var pressedSurface: Color {
        showsBand ? Palette.backgroundUnseenHover.semantic.color : Palette.backgroundPrimaryHover.semantic.color
    }

    private var plateColor: Color {
        showsBand ? Palette.backgroundUnseenPlate.semantic.color : Palette.backgroundSecondary.semantic.color
    }

    private var accessibilityText: String {
        mobileActivityAccessibilityLabel(
            title: spokenTitle,
            detail: detail,
            time: time,
            timeLabel: timeLabel,
            unread: unread,
            running: running,
            unreadLabel: strings.unread,
            runningLabel: strings.working
        )
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if let onOpen {
                Button(action: onOpen) {
                    rowContent(surface: restingSurface)
                }
                .buttonStyle(ActivityRowButtonStyle(
                    resting: restingSurface,
                    pressed: pressedSurface,
                    shape: hasActions ? UnevenRoundedRectangle(cornerRadii: .init()) : bandShape,
                    reduced: reducedMotion,
                    identity: identity,
                    plateColor: plateColor,
                    contentBuilder: { surface in rowContent(surface: surface) }
                ))
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(accessibilityText))
                .accessibilityAddTraits(.isButton)
            } else {
                rowContent(surface: restingSurface)
                    .background(restingSurface, in: bandShape)
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(Text(accessibilityText))
            }

            if hasActions {
                HStack(spacing: DesignTokens.spacing.scale.sm) {
                    actions
                }
                .padding(.leading, Metrics.inset + Metrics.identity + Metrics.textGap)
                .padding(.trailing, Metrics.inset)
                .padding(.bottom, Metrics.padBlock)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(restingSurface)
            }
        }
        .background(restingSurface, in: bandShape)
        .clipShape(bandShape)
        .opacity(isEnabled ? 1 : 0.5)
        .listRowInsets(EdgeInsets())
        .listRowSeparator(.hidden)
        .listRowBackground(Color.clear)
    }

    private var bandShape: UnevenRoundedRectangle {
        let r: CGFloat = showsBand ? CGFloat(DesignTokens.radius.roles.cardPt) : 0
        switch resolvedBand {
        case .none:
            return UnevenRoundedRectangle(cornerRadii: .init())
        case .single:
            return UnevenRoundedRectangle(cornerRadii: .init(topLeading: r, bottomLeading: r, bottomTrailing: r, topTrailing: r))
        case .start:
            return UnevenRoundedRectangle(cornerRadii: .init(topLeading: r, bottomLeading: 0, bottomTrailing: 0, topTrailing: r))
        case .middle:
            return UnevenRoundedRectangle(cornerRadii: .init())
        case .end:
            return UnevenRoundedRectangle(cornerRadii: .init(topLeading: 0, bottomLeading: r, bottomTrailing: r, topTrailing: 0))
        }
    }

    @ViewBuilder
    private func rowContent(surface: Color) -> some View {
        HStack(alignment: .top, spacing: 0) {
            ActivityIdentityView(identity: identity, surfaceColor: surface, plateColor: plateColor)
                .frame(width: Metrics.identity, height: Metrics.identity)
                .accessibilityHidden(true)

            VStack(alignment: .leading, spacing: DesignTokens.spacing.scale.x3xs) {
                titleText
                    .mobileTextStyle(DesignTokens.platform.listType.rowName)
                    .foregroundStyle(Palette.textIconPrimary.semantic.color)
                    .lineLimit(2)
                    .multilineTextAlignment(.leading)

                if let detail, !detail.isEmpty {
                    Text(detail)
                        .mobileTextStyle(DesignTokens.platform.listType.rowText)
                        .foregroundStyle(Palette.textIconSecondary.semantic.color)
                        .lineLimit(2)
                        .multilineTextAlignment(.leading)
                }
            }
            .frame(minHeight: Metrics.identity, alignment: .center)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.leading, Metrics.textGap)

            if hasPreview {
                preview
                    .frame(width: Metrics.previewWidth, height: Metrics.previewHeight)
                    .clipShape(RoundedRectangle(cornerRadius: DesignTokens.radius.ladder.xs))
                    .overlay {
                        RoundedRectangle(cornerRadius: DesignTokens.radius.ladder.xs)
                            .strokeBorder(Palette.borderHairline.semantic.color, lineWidth: Metrics.hairline)
                    }
                    .padding(.leading, Metrics.previewGap)
                    .accessibilityHidden(true)
            }

            ActivityStatusSlot(status: status, reducedMotion: reducedMotion)
                .frame(width: Metrics.status, height: Metrics.status)
                .padding(.top, (Metrics.identity - Metrics.status) / 2)
                .padding(.leading, Metrics.statusGap)
                .accessibilityHidden(true)
        }
        .padding(.horizontal, Metrics.inset)
        .padding(.vertical, Metrics.padBlock)
        .frame(maxWidth: .infinity, alignment: .leading)
        .contentShape(Rectangle())
    }
}

public extension MobileActivityRow where Preview == EmptyView, Actions == EmptyView {
    init(
        identity: MobileActivityIdentity,
        title: String,
        detail: String? = nil,
        time: String? = nil,
        timeLabel: String? = nil,
        unread: Bool = false,
        running: Bool = false,
        band: MobileActivityBand? = nil,
        onOpen: (@MainActor () -> Void)? = nil
    ) {
        self.init(
            identity: identity, title: title, detail: detail, time: time, timeLabel: timeLabel,
            unread: unread, running: running, band: band, onOpen: onOpen,
            preview: { EmptyView() }, actions: { EmptyView() }
        )
    }

    init(
        identity: MobileActivityIdentity,
        attributedTitle: AttributedString,
        detail: String? = nil,
        time: String? = nil,
        timeLabel: String? = nil,
        unread: Bool = false,
        running: Bool = false,
        band: MobileActivityBand? = nil,
        onOpen: (@MainActor () -> Void)? = nil
    ) {
        self.init(
            identity: identity, attributedTitle: attributedTitle, detail: detail, time: time,
            timeLabel: timeLabel, unread: unread, running: running, band: band, onOpen: onOpen,
            preview: { EmptyView() }, actions: { EmptyView() }
        )
    }
}

public extension MobileActivityRow where Actions == EmptyView {
    init(
        identity: MobileActivityIdentity,
        title: String,
        detail: String? = nil,
        time: String? = nil,
        timeLabel: String? = nil,
        unread: Bool = false,
        running: Bool = false,
        band: MobileActivityBand? = nil,
        onOpen: (@MainActor () -> Void)? = nil,
        @ViewBuilder preview: () -> Preview
    ) {
        self.init(
            identity: identity, title: title, detail: detail, time: time, timeLabel: timeLabel,
            unread: unread, running: running, band: band, onOpen: onOpen,
            preview: preview, actions: { EmptyView() }
        )
    }
}

public extension MobileActivityRow where Preview == EmptyView {
    init(
        identity: MobileActivityIdentity,
        title: String,
        detail: String? = nil,
        time: String? = nil,
        timeLabel: String? = nil,
        unread: Bool = false,
        running: Bool = false,
        band: MobileActivityBand? = nil,
        onOpen: (@MainActor () -> Void)? = nil,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(
            identity: identity, title: title, detail: detail, time: time, timeLabel: timeLabel,
            unread: unread, running: running, band: band, onOpen: onOpen,
            preview: { EmptyView() }, actions: actions
        )
    }
}

/// Date section heading aligned with `MobileActivityRow`'s leading inset (22 above, 8 below).
public struct MobileActivityHeading: View {
    private let title: String
    private let band: MobileActivityBand

    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.mobileActivityShowsBands) private var showsBandsOverride

    public init(_ title: String, band: MobileActivityBand = .none) {
        self.title = title
        self.band = band
    }

    private var tinted: Bool {
        (showsBandsOverride ?? (sizeClass == .regular)) && band == .middle
    }

    public var body: some View {
        Text(title)
            .mobileTextStyle(DesignTokens.typography.scale.captionSemibold.role)
            .foregroundStyle(Palette.textIconSecondary.semantic.color)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.top, Metrics.headingBefore)
            .padding(.bottom, Metrics.headingAfter)
            .padding(.horizontal, Metrics.inset)
            .background(tinted ? Palette.backgroundUnseen.semantic.color : Color.clear)
            .accessibilityAddTraits(.isHeader)
            .listRowInsets(EdgeInsets())
            .listRowSeparator(.hidden)
            .listRowBackground(Color.clear)
    }
}

/// Loading placeholder matching the exact geometry of `MobileActivityRow` so zero jump occurs when data arrives.
public struct MobileActivityRowPlaceholder: View {
    private let showsDetail: Bool
    private let showsPreview: Bool

    public init(showsDetail: Bool = true, showsPreview: Bool = false) {
        self.showsDetail = showsDetail
        self.showsPreview = showsPreview
    }

    public var body: some View {
        HStack(alignment: .top, spacing: 0) {
            Circle()
                .fill(Palette.backgroundSecondaryWeakest.semantic.color)
                .frame(width: Metrics.identity, height: Metrics.identity)

            VStack(alignment: .leading, spacing: DesignTokens.spacing.scale.x2xs) {
                RoundedRectangle(cornerRadius: DesignTokens.radius.ladder.xs)
                    .fill(Palette.backgroundSecondaryWeakest.semantic.color)
                    .frame(width: 132, height: 14)
                if showsDetail {
                    RoundedRectangle(cornerRadius: DesignTokens.radius.ladder.xs)
                        .fill(Palette.backgroundSecondaryWeakest.semantic.color)
                        .frame(width: 196, height: 14)
                }
            }
            .frame(minHeight: Metrics.identity, alignment: .center)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.leading, Metrics.textGap)

            if showsPreview {
                RoundedRectangle(cornerRadius: DesignTokens.radius.ladder.xs)
                    .fill(Palette.backgroundSecondaryWeakest.semantic.color)
                    .frame(width: Metrics.previewWidth, height: Metrics.previewHeight)
                    .padding(.leading, Metrics.previewGap)
            }

            Capsule()
                .fill(Palette.backgroundSecondaryWeakest.semantic.color)
                .frame(width: 14, height: 10)
                .frame(width: Metrics.status, height: Metrics.status)
                .padding(.top, (Metrics.identity - Metrics.status) / 2)
                .padding(.leading, Metrics.statusGap)
        }
        .padding(.horizontal, Metrics.inset)
        .padding(.vertical, Metrics.padBlock)
        .frame(maxWidth: .infinity, alignment: .leading)
        .mobileSkeleton()
        .listRowInsets(EdgeInsets())
        .listRowSeparator(.hidden)
        .listRowBackground(Color.clear)
    }
}

private struct ActivityRowButtonStyle<RowContent: View>: ButtonStyle {
    let resting: Color
    let pressed: Color
    let shape: UnevenRoundedRectangle
    let reduced: Bool
    let identity: MobileActivityIdentity
    let plateColor: Color
    let contentBuilder: @MainActor (Color) -> RowContent

    func makeBody(configuration: Configuration) -> some View {
        let surface = configuration.isPressed ? pressed : resting
        contentBuilder(surface)
            .background(surface, in: shape)
            .animation(reduced ? nil : .easeOut(duration: DesignTokens.interaction.hoverS), value: configuration.isPressed)
    }
}

private struct ActivityIdentityView: View {
    let identity: MobileActivityIdentity
    let surfaceColor: Color
    let plateColor: Color

    var body: some View {
        switch identity {
        case .person(let avatar):
            ActivityAvatarCircle(avatar: avatar, size: Metrics.identity, plateColor: plateColor, fontSize: 14)
        case .pair(let first, let second):
            let inset = (Metrics.identity - Metrics.face) / 2 - Metrics.faceShift
            ZStack {
                ActivityAvatarCircle(avatar: first, size: Metrics.face, plateColor: plateColor, fontSize: 11)
                    .padding(.top, inset)
                    .padding(.leading, inset)
                    .frame(width: Metrics.identity, height: Metrics.identity, alignment: .topLeading)
                ActivityAvatarCircle(avatar: second, size: Metrics.face, plateColor: plateColor, fontSize: 11)
                    .background {
                        Circle()
                            .fill(surfaceColor)
                            .frame(width: Metrics.face + Metrics.faceRim * 2, height: Metrics.face + Metrics.faceRim * 2)
                    }
                    .padding(.bottom, inset)
                    .padding(.trailing, inset)
                    .frame(width: Metrics.identity, height: Metrics.identity, alignment: .bottomTrailing)
            }
            .frame(width: Metrics.identity, height: Metrics.identity)
        case .system(let systemImage):
            ZStack {
                Circle().fill(plateColor)
                Image(systemName: systemImage)
                    .font(.system(size: Metrics.glyph, weight: .regular))
                    .foregroundStyle(Palette.textIconPrimary.semantic.color)
            }
            .frame(width: Metrics.identity, height: Metrics.identity)
        }
    }
}

private struct ActivityAvatarCircle: View {
    let avatar: MobileActivityAvatar
    let size: Double
    let plateColor: Color
    let fontSize: Double

    var body: some View {
        ZStack {
            Circle().fill(plateColor)
            if let image = avatar.image {
                image
                    .resizable()
                    .scaledToFill()
                    .frame(width: size, height: size)
                    .clipShape(Circle())
            } else {
                Text(mobileActivityInitials(name: avatar.name, explicit: avatar.initials))
                    .font(.system(size: fontSize, weight: .semibold))
                    .foregroundStyle(Palette.textIconPrimary.semantic.color)
            }
        }
        .frame(width: size, height: size)
        .overlay {
            Circle().strokeBorder(Palette.borderHairline.semantic.color, lineWidth: Metrics.hairline)
        }
    }
}

private struct ActivityStatusSlot: View {
    let status: MobileActivityStatus
    let reducedMotion: Bool

    var body: some View {
        ZStack(alignment: .center) {
            switch status {
            case .running:
                if reducedMotion {
                    Circle()
                        .trim(from: 0, to: 0.72)
                        .stroke(Palette.textIconSecondary.semantic.color, style: StrokeStyle(lineWidth: 2, lineCap: .round))
                        .frame(width: 14, height: 14)
                } else {
                    ProgressView()
                        .progressViewStyle(.circular)
                        .scaleEffect(0.75)
                }
            case .unread:
                Circle()
                    .fill(Palette.borderFocus.semantic.color)
                    .frame(width: Metrics.dot, height: Metrics.dot)
            case .time(let text):
                Text(text)
                    .mobileTextStyle(DesignTokens.platform.listType.time)
                    .foregroundStyle(Palette.textIconSecondary.semantic.color)
                    .monospacedDigit()
                    .lineLimit(1)
                    .fixedSize()
                    .frame(width: Metrics.status, height: Metrics.status, alignment: .trailing)
            case .none:
                Color.clear
            }
        }
        .frame(width: Metrics.status, height: Metrics.status)
    }
}
#endif
