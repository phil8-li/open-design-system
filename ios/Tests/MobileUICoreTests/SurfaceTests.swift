import MobileUICore
import XCTest

private struct ResultItem: Identifiable, Equatable, Sendable {
    let id: String
}

/// Intentionally ignores cancellation: a service is allowed to finish late.
private actor SearchService {
    var calls: [String: CheckedContinuation<[ResultItem], any Error>] = [:]
    var delays: [Duration] = []
    func record(_ delay: Duration) { delays.append(delay) }
    func search(_ query: String) async throws -> [ResultItem] {
        try await withCheckedThrowingContinuation { calls[query] = $0 }
    }
    func waitFor(_ query: String) async {
        let deadline = ContinuousClock.now + .seconds(10)
        while calls[query] == nil, ContinuousClock.now < deadline { try? await Task.sleep(for: .milliseconds(1)) }
        XCTAssertNotNil(calls[query])
    }
    func finish(_ query: String, error: Bool = false) {
        let request = calls.removeValue(forKey: query)
        if error { request?.resume(throwing: URLError(.notConnectedToInternet)) }
        else { request?.resume(returning: [ResultItem(id: query)]) }
    }
}

final class SurfaceTests: XCTestCase {
    func testCollectionLoading() {
        for count: Int? in [0, 1, 2, 5, nil] {
            XCTAssertEqual(MobileCollectionLoad(rows: 0, count: count).placeholderCount, count ?? 1)
        }
        XCTAssertEqual(MobileCollectionLoad(rows: 0, count: 0), .pending(0))
        XCTAssertEqual(MobileCollectionLoad(rows: 0, complete: true), .empty)
        XCTAssertEqual(MobileCollectionLoad(rows: 0, failed: true), .failed)
        XCTAssertEqual(MobileCollectionLoad(rows: 2, failed: true), .content)
        XCTAssertEqual(MobileCollectionLoad(rows: 2, count: 5).placeholderCount, 0)
    }

    @MainActor func testIdleSearchHasNoPlaceholders() async {
        let model = MobileAsyncSearchModel<ResultItem> { _ in [] }
        XCTAssertEqual(model.results(rows: 0), .idle)
        XCTAssertEqual(model.results(rows: 1), .content)
        model.setQuery("one")
        XCTAssertEqual(model.results(rows: 0, count: 2), .pending(2))
        model.setQuery("")
        XCTAssertEqual(model.results(rows: 0, count: 2), .idle)
        model.setQuery("two")
        model.setEnabled(false)
        model.setEnabled(true)
        XCTAssertEqual(model.results(rows: 0), .idle)
        XCTAssertEqual(model.results(rows: 0).placeholderCount, 0)
    }

    @MainActor func testRefreshKeepsRowsUntilACompleteRead() async {
        let service = SearchService()
        let model = MobileAsyncSearchModel(sleep: { _ in }, search: service.search)
        XCTAssertEqual(model.results(rows: 0), .idle)
        model.setQuery("one")
        await service.waitFor("one")
        await service.finish("one")
        for _ in 0..<1000 where model.items.isEmpty { await Task.yield() }
        XCTAssertEqual(model.results(rows: 0), .empty)
        model.retry()
        XCTAssertEqual(model.results(rows: model.items.count), .content)
        XCTAssertEqual(model.items.first?.id, "one")
        await service.waitFor("one")
        await service.finish("one", error: true)
        for _ in 0..<1000 where model.state == .loading { await Task.yield() }
        XCTAssertEqual(model.items.first?.id, "one")
        XCTAssertEqual(model.results(rows: 0), .failed)
        model.setQuery("two")
        XCTAssertTrue(model.items.isEmpty)
        XCTAssertEqual(model.results(rows: 0), .pending(nil))
        model.cancel()
    }

    @MainActor func testQueriesReplacedDuringDebounceNeverReachService() async {
        let service = SearchService()
        let model = MobileAsyncSearchModel(sleep: { _ in await Task.yield() }, search: service.search)
        model.setQuery("r")
        model.setQuery("ri")
        model.setQuery("river")
        await service.waitFor("river")
        let requests = await service.calls.keys.sorted()
        XCTAssertEqual(requests, ["river"])
        await service.finish("river")
        for _ in 0..<1000 where model.items.isEmpty { await Task.yield() }
        XCTAssertEqual(model.items.first?.id, "river")
        model.setEnabled(false)
        XCTAssertTrue(model.items.isEmpty)
        XCTAssertEqual(model.state, .disabled(reason: nil))
    }

    @MainActor func testNewQueryRejectsLateResult() async {
        let service = SearchService()
        let model = MobileAsyncSearchModel(sleep: { await service.record($0) }, search: service.search)
        model.setQuery("first")
        await service.waitFor("first")
        model.setQuery("second")
        await service.waitFor("second")
        XCTAssertEqual(model.state, .loading)
        await service.finish("second")
        for _ in 0..<1000 where model.items.isEmpty { await Task.yield() }
        await service.finish("first", error: true)
        for _ in 0..<10 { await Task.yield() }
        let delays = await service.delays
        XCTAssertEqual(delays, [.milliseconds(250), .milliseconds(250)])
        XCTAssertEqual(model.items, [ResultItem(id: "second")])
        XCTAssertEqual(model.query, "second")
        XCTAssertEqual(model.generation, 2)
        XCTAssertEqual(model.state, .normal)
    }

    @MainActor func testRetryCancellationAndRevocation() async {
        let service = SearchService()
        let model = MobileAsyncSearchModel(sleep: { _ in }, search: service.search)
        model.setQuery("abc")
        await service.waitFor("abc")
        await service.finish("abc", error: true)
        for _ in 0..<1000 where model.state == .loading { await Task.yield() }
        guard case .error(_, true) = model.state else { return XCTFail("Expected retry") }
        model.retry()
        await service.waitFor("abc")
        await service.finish("abc")
        for _ in 0..<1000 where model.items.isEmpty { await Task.yield() }
        XCTAssertEqual(model.items.first?.id, "abc")
        model.setQuery("next")
        await service.waitFor("next")
        model.cancel()
        await service.finish("next")
        for _ in 0..<10 { await Task.yield() }
        XCTAssertEqual(model.query, "next")
        XCTAssertEqual(model.state, .cancelled)
        XCTAssertFalse(model.items.contains(.init(id: "next")))
        model.retry()
        await service.waitFor("next")
        model.setEnabled(false, reason: "Private")
        await service.finish("next")
        model.retry()
        model.setQuery("invalid")
        for _ in 0..<10 { await Task.yield() }
        XCTAssertEqual(model.state, .disabled(reason: "Private"))
        XCTAssertTrue(model.items.isEmpty)
        XCTAssertEqual(model.generation, 8)
        let pending = await service.calls.count
        XCTAssertEqual(pending, 0)
        model.setEnabled(true)
        model.setQuery("")
        XCTAssertEqual(model.state, .normal)
    }

    @MainActor func testEscapeTopDownAndSingleSheetOwnership() async {
        let layers = MobileLayerCoordinator()
        var callbacks: [String] = []
        layers.pushLayer("drawer") { callbacks.append("drawer") }
        XCTAssertTrue(layers.presentSheet("sheet") { callbacks.append("sheet") })
        XCTAssertFalse(layers.presentSheet("second") { XCTFail() })
        layers.pushLayer("panel") { callbacks.append("panel") }
        XCTAssertEqual(layers.layers, ["drawer", "sheet", "panel"])
        XCTAssertTrue(layers.handleEscape())
        XCTAssertEqual(layers.activeSheet, "sheet")
        XCTAssertTrue(layers.handleEscape())
        XCTAssertNil(layers.activeSheet)
        layers.remove("sheet")
        XCTAssertTrue(layers.handleEscape())
        XCTAssertFalse(layers.handleEscape())
        XCTAssertEqual(callbacks, ["panel", "sheet", "drawer"])
    }

    func testTitleBoundaryMissingFrameAndSwitch() {
        var title = TitleHandoffState()
        var metrics = TitleHandoffMetrics(documentKey: "a", titleLastLineMaxY: 1000, viewportTop: 72)
        for (y, expected) in [(1000.0, false), (72.01, false), (72, true), (71, true), (73, false), (70, true)] {
            metrics.titleLastLineMaxY = y
            title.update(documentKey: "a", metrics: metrics)
            XCTAssertEqual(title.showsCompactTitle, expected)
            title.update(documentKey: "a", metrics: nil)
            XCTAssertEqual(title.showsCompactTitle, expected)
        }
        title.update(documentKey: "b", metrics: metrics)
        XCTAssertFalse(title.showsCompactTitle)
        XCTAssertEqual(title.documentKey, "b")
    }

    @MainActor func testContextEntryPointsOneCallbackAndConfirmation() async {
        let layers = MobileLayerCoordinator()
        let presenter = MobileContextActionPresenter(layers: layers)
        let remove = MobileContextAction(id: "remove", label: "Remove", systemImage: "trash", role: .destructive,
            confirmation: .init(title: "Remove?", message: nil, confirmLabel: "Remove", cancelLabel: "Cancel"))
        let blocked = MobileContextAction(id: "blocked", label: "Disabled", systemImage: "stop", isEnabled: false)
        var calls = [String]()
        for trigger: MobileContextTrigger in [.moreButton, .longPress, .accessibilityAction, .keyboardMenu] {
            XCTAssertTrue(presenter.present(targetID: "one", actions: [blocked, remove], trigger: trigger) {
                calls.append($0 + $1)
            })
            XCTAssertEqual(presenter.trigger, trigger)
            XCTAssertFalse(presenter.present(targetID: "two", actions: [remove], trigger: trigger) { _, _ in XCTFail() })
            presenter.choose("blocked")
            presenter.choose("absent")
            XCTAssertEqual(presenter.phase, .choosing)
            presenter.choose("remove")
            XCTAssertEqual(presenter.phase, .confirming(remove))
            presenter.choose("remove")
            let before = calls.count
            presenter.confirm()
            presenter.confirm()
            XCTAssertEqual(calls.count, before + 1)
            XCTAssertEqual(calls.last, "oneremove")
            XCTAssertEqual(presenter.phase, .idle)
            XCTAssertNil(layers.activeSheet)
        }
    }

    @MainActor func testNormalActionClearsLayerBeforeReentrantPresentation() async {
        let layers = MobileLayerCoordinator()
        let presenter = MobileContextActionPresenter(layers: layers)
        let action = MobileContextAction(id: "edit", label: "Edit", systemImage: "pencil")
        var count = 0
        XCTAssertTrue(presenter.present(targetID: "one", actions: [action], trigger: .moreButton) { target, id in
            count += 1
            XCTAssertEqual(target, "one")
            XCTAssertEqual(id, "edit")
            XCTAssertEqual(presenter.phase, .idle)
            XCTAssertTrue(layers.presentSheet("editor") {})
        })
        presenter.choose("edit")
        presenter.choose("edit")
        XCTAssertEqual(count, 1)
        XCTAssertEqual(layers.activeSheet, "editor")
    }

    @MainActor func testEscapeAndPermissionLossClearTargets() async {
        let layers = MobileLayerCoordinator()
        let presenter = MobileContextActionPresenter(layers: layers)
        let action = MobileContextAction(id: "edit", label: "Edit", systemImage: "pencil")
        let denied: @MainActor (String, String) -> Void = { _, _ in XCTFail() }
        XCTAssertFalse(presenter.present(targetID: "a", actions: [], trigger: .longPress, perform: denied))
        XCTAssertTrue(layers.presentSheet("other") {})
        XCTAssertFalse(presenter.present(targetID: "a", actions: [action], trigger: .moreButton, perform: denied))
        layers.remove("other")
        XCTAssertTrue(presenter.present(targetID: "a", actions: [action], trigger: .longPress, perform: denied))
        XCTAssertTrue(layers.handleEscape())
        XCTAssertNil(presenter.trigger)
        XCTAssertTrue(presenter.present(targetID: "b", actions: [action], trigger: .longPress, perform: denied))
        presenter.dismiss()
        presenter.choose(action.id)
        XCTAssertNil(presenter.targetID)
        XCTAssertTrue(presenter.actions.isEmpty)
        XCTAssertTrue(layers.layers.isEmpty)
    }

    #if !DEBUG
    @MainActor func testDestructiveActionWithoutConfirmationCannotExecute() async {
        let presenter = MobileContextActionPresenter()
        let action = MobileContextAction(id: "purge", label: "Purge", systemImage: "trash", role: .destructive)
        _ = presenter.present(targetID: "a", actions: [action], trigger: .longPress) { _, _ in XCTFail() }
        presenter.choose(action.id)
        presenter.confirm()
    }
    #endif
}
