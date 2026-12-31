# Empty and recovery states

Import `css/optical-center.css`. Give the host a definite height or the
remaining space in a column. Keep persistent controls outside it.

```html
<div class="optical-center">
  <section aria-labelledby="state-title">
    <img src="folder.svg" width="160" height="120" alt="">
    <h2 id="state-title">Keep related files together</h2>
    <p>Create a folder to organize your files.</p>
    <button type="button">Create folder</button>
  </section>
</div>
```

Use one group with a drawing, title, explanation and one useful action.
Connect the button to the same permitted command as the toolbar. For
read-only access, offer navigation. For a failed read, offer recovery.
Show an empty result only after a complete read. Reserve the same geometry
during loading. Keep small filter misses in flow.

The group starts at 0.45 × host height − half the group height. Equal auto
margins and a tail of 10% of the host produce that center. On a short screen
the tail contracts first, then the host scrolls with both insets intact.
Measure the visible group excluding padding. Test wrapped text and keyboard
access to the last control at high zoom.

For animated drawings, use the enclosing card or control as the event target.
Replay on pointer entry, focus within and touch tap. Leave activation to the
native click. Keep the drawing static for reduced motion and data saving.

On a phone, also play the drawing once when its tab is selected. A tap on the
drawing or the page around it replays it. Coming back from the background or
selecting the current tab again does not.

## First-use placeholders

A collection that holds more than one kind of item can show a dashed
placeholder for each, such as a folder and a card, in the exact shape and
position of the real item. Put a small drawing and a short label inside. The
placeholder is a button that creates the item. Show it only while the
collection is empty and the person may add to it, and hide it during a search.
