import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { mount } from '@vue/test-utils';

import IssueCount from './IssueCount.vue';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-22T12:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

test('IssueCount describes a past update as days ago', () => {
  const wrapper = mount(IssueCount, {
    props: {
      issueCount: 12,
      lastUpdated: new Date('2026-12-19T12:00:00Z'),
    },
  });

  expect(wrapper.find('.count').text()).toBe('12');
  expect(wrapper.find('.count').attributes('title')).toBe(
    'Last updated 3 days ago'
  );
  wrapper.unmount();
});

test('IssueCount describes a recent past update', () => {
  const wrapper = mount(IssueCount, {
    props: {
      issueCount: 12,
      lastUpdated: new Date('2026-12-22T11:00:00Z'),
    },
  });

  expect(wrapper.find('.count').attributes('title')).toBe(
    'Last updated about 1 hour ago'
  );
  wrapper.unmount();
});

test('IssueCount describes missing activity without a relative time', () => {
  const wrapper = mount(IssueCount, {
    props: { issueCount: 12 },
  });

  expect(wrapper.find('.count').attributes('title')).toBe(
    'No recent activity'
  );
  wrapper.unmount();
});
