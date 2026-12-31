import Foundation
import Observation

public enum MobileSurfaceState: Hashable, Sendable {
    case normal, loading, cancelled
    case disabled(reason: String?)
    case error(message: String, isRetryable: Bool)
    case recovered(message: String?)
}

/// Resolve visible rows before inspecting the read. A size hint alone cannot prove emptiness.
public enum MobileCollectionLoad: Equatable, Sendable {
    case idle, pending(Int?), content, empty, failed

    public init(rows: Int, complete: Bool = false, failed: Bool = false, count: Int? = nil) {
        if rows > 0 { self = .content }
        else if failed { self = .failed }
        else if complete { self = .empty }
        else { self = .pending(count) }
    }

    public var placeholderCount: Int {
        guard case .pending(let count) = self else { return 0 }
        return max(0, count ?? 1)
    }
}

public typealias MobileSleep = @Sendable (Duration) async throws -> Void

@MainActor @Observable
public final class MobileAsyncSearchModel<Item: Identifiable & Sendable> where Item.ID: Sendable {
    public private(set) var query = ""
    public private(set) var items: [Item] = []
    public private(set) var state: MobileSurfaceState = .normal
    private var hasResult = false
    public private(set) var generation: UInt64 = 0

    private let debounce: Duration
    private let sleep: MobileSleep
    private let search: @Sendable (String) async throws -> [Item]
    @ObservationIgnored private var task: Task<Void, Never>?

    public init(debounce: Duration = .milliseconds(250),
                sleep: @escaping MobileSleep = { try await Task.sleep(for: $0) },
                search: @escaping @Sendable (String) async throws -> [Item]) {
        self.debounce = debounce
        self.sleep = sleep
        self.search = search
    }

    deinit { task?.cancel() }

    public func setQuery(_ text: String) {
        invalidate()
        if case .disabled = state { return }
        if query != text { items.removeAll(); hasResult = false }
        query = text
        start(retrying: false)
    }

    /// Pass the number of rows left after local filtering.
    public func results(rows: Int, count: Int? = nil) -> MobileCollectionLoad {
        switch state {
        case .normal, .recovered:
            if rows == 0 && !hasResult { return .idle }
            return MobileCollectionLoad(rows: rows, complete: true)
        case .loading:
            return MobileCollectionLoad(rows: rows, count: count)
        default:
            return MobileCollectionLoad(rows: rows, failed: true)
        }
    }

    public func retry() {
        invalidate()
        if case .disabled = state { return }
        start(retrying: true)
    }

    public func cancel() {
        invalidate()
        if case .disabled = state { return }
        state = .cancelled
    }

    /// Re-enabling the source does not silently resubmit a private query.
    public func setEnabled(_ enabled: Bool, reason: String? = nil) {
        invalidate()
        if !enabled { items.removeAll(); hasResult = false }
        state = enabled ? .normal : .disabled(reason: reason)
    }

    private func invalidate() {
        generation &+= 1
        task?.cancel()
        task = nil
    }

    private func start(retrying: Bool) {
        guard !query.isEmpty else { state = .normal; return }
        state = .loading
        task = Task { [weak self, generation, query, sleep, debounce, search] in
            do {
                if !retrying { try await sleep(debounce) }
                guard !Task.isCancelled, self?.generation == generation else { return }
                let result = try await search(query)
                guard let self, !Task.isCancelled, self.generation == generation else { return }
                self.items = result
                self.hasResult = true
                self.state = retrying ? .recovered(message: nil) : .normal
            } catch {
                guard let self, !Task.isCancelled, self.generation == generation else { return }
                self.state = error is CancellationError ? .cancelled : .error(message: error.localizedDescription, isRetryable: true)
            }
        }
    }
}

/// Scene-local registry. Removing the owner's entry before the callback lets
/// the callback present its next layer without competing with itself.
@MainActor @Observable
public final class MobileLayerCoordinator {
    public private(set) var layers: [String] = []
    public private(set) var activeSheet: String?
    @ObservationIgnored private var callbacks: [String: @MainActor () -> Void] = [:]

    public init() {}

    public func presentSheet(_ id: String, onEscape: @escaping @MainActor () -> Void) -> Bool {
        guard activeSheet == nil else { return false }
        activeSheet = id
        pushLayer(id, onEscape: onEscape)
        return true
    }

    public func pushLayer(_ id: String, onEscape: @escaping @MainActor () -> Void) {
        layers.removeAll { $0 == id }
        layers.append(id)
        callbacks[id] = onEscape
    }

    public func remove(_ id: String) {
        if activeSheet == id { activeSheet = nil }
        layers.removeAll { $0 == id }
        callbacks[id] = nil
    }

    public func handleEscape() -> Bool {
        guard let id = layers.last, let callback = callbacks[id] else { return false }
        remove(id)
        callback()
        return true
    }
}
