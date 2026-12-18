import { linearGradientDef, patternDotsDef, patternLinesDef } from '@nivo/core'
import { LegendSvgItem } from '@nivo/legends'
import { act, create, ReactTestRenderer } from 'react-test-renderer'
import { Bar, BarItem } from '../'
import type { BarLegendProps, BarSvgProps } from '../'

type Datum = Record<'id', string> & Record<'one' | 'two', number>

const defs = [
    patternDotsDef('dots', { background: '#c0d0e0', color: '#223344' }),
    patternLinesDef('lines', { background: '#ecdccb', color: '#3c2a18' }),
]
const seriesFills = [
    { match: { id: 'one' }, id: 'dots' },
    { match: { id: 'two' }, id: 'lines' },
]
const legend: BarLegendProps = {
    dataFrom: 'keys',
    anchor: 'right',
    direction: 'column',
    symbolShape: 'square',
    symbolSize: 16,
    itemWidth: 80,
    itemHeight: 22,
    translateX: 85,
}

const chart = (props: Partial<BarSvgProps<Datum>> = {}) => (
    <Bar<Datum>
        width={420}
        height={240}
        margin={{ top: 10, right: 110, bottom: 22, left: 40 }}
        data={[
            { id: 'A', one: 2, two: 3 },
            { id: 'B', one: 4, two: 2 },
        ]}
        keys={['one', 'two']}
        colors={['#34699a', '#8e5a36']}
        animate={false}
        enableLabel={false}
        layers={['bars', 'legends']}
        legends={[legend]}
        defs={defs}
        fill={seriesFills}
        role="img"
        ariaLabel="Patterned sales bars"
        {...props}
    />
)

const legendEntries = (instance: ReactTestRenderer) => instance.root.findAllByType(LegendSvgItem)
const legendFills = (instance: ReactTestRenderer) =>
    Object.fromEntries(
        legendEntries(instance).map(item => [
            item.props.data.id,
            item.findAllByType('rect').find(rect => rect.props.width === 16)?.props.fill,
        ])
    )
const barFills = (instance: ReactTestRenderer) =>
    instance.root.findAllByType(BarItem).map(item => item.props.bar.data.fill)

describe('Bar legend patterns', () => {
    it.each(['grouped', 'stacked'] as const)('shows bound patterns for %s series', groupMode => {
        const instance = create(chart({ groupMode }))

        expect(legendFills(instance)).toEqual({ one: 'url(#dots)', two: 'url(#lines)' })
        expect(barFills(instance).sort()).toEqual([
            'url(#dots)',
            'url(#dots)',
            'url(#lines)',
            'url(#lines)',
        ])
        expect(instance.root.findByType('svg').props['aria-label']).toBe('Patterned sales bars')
        expect(
            legendEntries(instance)
                .map(item => item.props.data.label)
                .sort()
        ).toEqual(['one', 'two'])
    })

    it('agrees on fills within each index when the legend describes indexes', () => {
        const instance = create(
            chart({
                legends: [{ ...legend, dataFrom: 'indexes' }],
                fill: [
                    { match: { indexValue: 'A' }, id: 'dots' },
                    { match: { indexValue: 'B' }, id: 'lines' },
                ],
            })
        )

        expect(legendFills(instance)).toEqual({ A: 'url(#dots)', B: 'url(#lines)' })
        const mixedIndexes = create(chart({ legends: [{ ...legend, dataFrom: 'indexes' }] }))
        expect(legendFills(mixedIndexes)).toEqual({ A: '#34699a', B: '#34699a' })
    })

    it('uses the normal color for a series with differing or missing patterns', () => {
        const instance = create(
            chart({
                fill: [
                    { match: { id: 'one', indexValue: 'A' }, id: 'dots' },
                    { match: { id: 'one', indexValue: 'B' }, id: 'lines' },
                    { match: { id: 'two', indexValue: 'A' }, id: 'dots' },
                ],
            })
        )

        expect(legendFills(instance)).toEqual({ one: '#34699a', two: '#8e5a36' })
        expect(barFills(instance).filter(Boolean).sort()).toEqual([
            'url(#dots)',
            'url(#dots)',
            'url(#lines)',
        ])
    })

    it('compares resolved fills when a definition inherits the bar color', () => {
        const instance = create(
            chart({
                colorBy: 'indexValue',
                defs: [patternDotsDef('dots', { background: 'inherit', color: '#223344' })],
                fill: [{ match: '*', id: 'dots' }],
            })
        )

        expect(new Set(barFills(instance))).toEqual(
            new Set(['url(#dots.bg.#34699a)', 'url(#dots.bg.#8e5a36)'])
        )
        expect(legendEntries(instance).every(item => item.props.data.fill === undefined)).toBe(true)
    })

    it('omits a fill for a hidden or zero-area series', () => {
        const hidden = create(chart({ initialHiddenIds: ['one'] }))
        expect(
            legendEntries(hidden).find(item => item.props.data.id === 'one')?.props.data.fill
        ).toBeUndefined()
        expect(legendFills(hidden).two).toBe('url(#lines)')

        const zero = create(
            chart({
                data: [
                    { id: 'A', one: 0, two: 3 },
                    { id: 'B', one: 0, two: 2 },
                ],
            })
        )
        expect(legendFills(zero)).toEqual({ one: '#34699a', two: 'url(#lines)' })
    })

    it('keeps solid swatches for gradients, explicit legend data, and charts without bars', () => {
        const gradient = create(
            chart({
                defs: [
                    linearGradientDef('gradient', [
                        { offset: 0, color: '#445577' },
                        { offset: 100, color: '#112233' },
                    ]),
                ],
                fill: [{ match: '*', id: 'gradient' }],
            })
        )
        expect(legendFills(gradient)).toEqual({ one: '#34699a', two: '#8e5a36' })
        expect(barFills(gradient)).toEqual(Array(4).fill('url(#gradient)'))

        const explicit = create(
            chart({
                legends: [{ ...legend, data: [{ id: 'one', label: 'Custom', color: '#123456' }] }],
            })
        )
        expect(legendFills(explicit)).toEqual({ one: '#123456' })

        const noBars = create(chart({ layers: ['legends'] }))
        expect(legendFills(noBars)).toEqual({ one: '#34699a', two: '#8e5a36' })
    })

    it('restores solid chart and legend colors when pattern rules are removed', () => {
        const instance = create(chart())
        expect(legendFills(instance)).toEqual({ one: 'url(#dots)', two: 'url(#lines)' })

        act(() => instance.update(chart({ fill: [] })))

        expect(legendFills(instance)).toEqual({ one: '#34699a', two: '#8e5a36' })
        expect(barFills(instance)).toEqual(Array(4).fill(undefined))
    })
})
