import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { Accordion } from '../../dist/react/Accordion';

const meta: Meta = { title: 'Brand/Accordion', parameters: { layout: 'padded', scale: 'brand' } };
export default meta;

export const Questions: StoryObj = {
  render: () => (
    <Accordion items={[
      { id: 'account', question: 'Can I add a team member?', answer: 'Invite them from Settings.' },
      { id: 'pricing', question: 'Where can I see prices?', answer: <p>See <a href="#plans">all plans</a>.</p> },
    ]} />
  ),
  play: async ({ canvas }) => {
    const [first, second] = canvas.getAllByRole('button');
    await expect(first).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(first);
    second.focus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getAllByRole('region')).toHaveLength(2);
    await expect(canvas.getByRole('region', { name: second.textContent! })).toHaveAttribute('id', second.getAttribute('aria-controls'));
    await userEvent.keyboard(' ');
    await expect(second).toHaveAttribute('aria-expanded', 'false');
    await expect(first).toHaveAttribute('aria-expanded', 'true');
  },
};
