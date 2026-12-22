import { Section } from "../bits";

export function AboutPanel() {
  return (
    <div>
      <h2 className="text-2xl font-semibold tracking-[-0.02em]">About</h2>
      <p className="mt-4 text-lg leading-relaxed text-ink">An exploration of how data, design, technology and business thinking intersect to create better products and smarter decisions.</p>
      <Section title="The idea">
        <p>Data does not exist in isolation. Products do not exist in isolation. Every business decision is connected to something else.</p>
      </Section>
      <Section title="Reading the map">
        <ul className="space-y-2">
          <li>Faint points are concepts you have not opened yet.</li>
          <li>Outlined shapes are open. Solid shapes are ones you have explored.</li>
          <li>Colour and shape both show the domain a concept belongs to.</li>
          <li>Arrows show which way a relationship works. Tap a bright line to read its reason.</li>
          <li>Explore three concepts that all connect to each other and the space between them lights up. That is a field.</li>
        </ul>
      </Section>
      <Section title="Getting around">
        <ul className="space-y-2">
          <li>Drag the background to move, and scroll or pinch to zoom.</li>
          <li>Drag any node to rearrange it. A domain brings its concepts along.</li>
          <li>Select an open node again to close its branch.</li>
          <li>On a keyboard, press / to search and Escape to step back.</li>
        </ul>
      </Section>
      <Section title="Please note">
        <p>This is an independent thought-leadership and educational project. The concepts and relationships are general knowledge, the examples are illustrative, and nothing here represents the data of any company.</p>
      </Section>
    </div>
  );
}
