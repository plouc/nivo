import {
    BarDatum,
    BarLegendProps,
    BarSvgProps,
    BarsWithHidden,
    ComputedBarDatumWithValue,
    LegendData,
    LegendLabelDatum,
} from '../types'
import { getPropertyAccessor } from '@nivo/core'
import uniqBy from 'lodash/uniqBy.js'

export const getLegendDataForKeys = <RawDatum extends BarDatum>(
    bars: BarsWithHidden<RawDatum>,
    layout: NonNullable<BarSvgProps<RawDatum>['layout']>,
    direction: BarLegendProps['direction'],
    groupMode: NonNullable<BarSvgProps<RawDatum>['groupMode']>,
    reverse: boolean,
    getLegendLabel: (datum: LegendLabelDatum<RawDatum>) => string
): LegendData[] => {
    const data = uniqBy(
        bars.map(bar => ({
            id: bar.data.id,
            label: getLegendLabel(bar.data),
            hidden: bar.data.hidden,
            color: bar.color ?? '#000',
        })),
        ({ id }) => id
    )

    if (
        (layout === 'vertical' &&
            groupMode === 'stacked' &&
            direction === 'column' &&
            reverse !== true) ||
        (layout === 'horizontal' && groupMode === 'stacked' && reverse === true)
    ) {
        data.reverse()
    }

    return data
}

export const getLegendDataForIndexes = <RawDatum extends BarDatum>(
    bars: BarsWithHidden<RawDatum>,
    layout: NonNullable<BarSvgProps<RawDatum>['layout']>,
    getLegendLabel: (datum: LegendLabelDatum<RawDatum>) => string
): LegendData[] => {
    const data = uniqBy(
        bars.map(bar => ({
            id: bar.data.indexValue ?? '',
            label: getLegendLabel(bar.data),
            hidden: bar.data.hidden,
            color: bar.color ?? '#000',
        })),
        ({ id }) => id
    )

    if (layout === 'horizontal') {
        data.reverse()
    }

    return data
}

export const getLegendData = <RawDatum extends BarDatum>({
    bars,
    direction,
    from,
    groupMode,
    layout,
    legendLabel,
    reverse,
}: Pick<Required<BarSvgProps<RawDatum>>, 'layout' | 'groupMode'> & {
    bars: BarsWithHidden<RawDatum>
    direction: BarLegendProps['direction']
    from: BarLegendProps['dataFrom']
    legendLabel: BarSvgProps<RawDatum>['legendLabel']
    reverse: boolean
}) => {
    const getLegendLabel = getPropertyAccessor(
        legendLabel ?? (from === 'indexes' ? 'indexValue' : 'id')
    )

    if (from === 'indexes') {
        return getLegendDataForIndexes(bars, layout, getLegendLabel)
    }

    return getLegendDataForKeys(bars, layout, direction, groupMode, reverse, getLegendLabel)
}

const getSharedPatternFills = <RawDatum extends BarDatum>(
    bars: readonly ComputedBarDatumWithValue<RawDatum>[],
    from: BarLegendProps['dataFrom'],
    patternFills: ReadonlySet<string>
) => {
    const shared = new Map<LegendData['id'], LegendData['fill']>()

    for (const { data, width, height } of bars) {
        if (data.hidden || width <= 0 || height <= 0) continue

        const id = from === 'keys' ? data.id : data.indexValue
        const fill = data.fill && patternFills.has(data.fill) ? data.fill : undefined
        // A swatch should not imply that bars with different or missing fills share a pattern.
        shared.set(id, !shared.has(id) || shared.get(id) === fill ? fill : undefined)
    }

    return shared
}

export const getLegendDataWithPatterns = <RawDatum extends BarDatum>(
    legends: [BarLegendProps, LegendData[]][],
    bars: readonly ComputedBarDatumWithValue<RawDatum>[],
    patternFills: ReadonlySet<string>
): [BarLegendProps, LegendData[]][] => {
    if (patternFills.size === 0) return legends

    const fillsBySource = new Map<
        BarLegendProps['dataFrom'],
        Map<LegendData['id'], LegendData['fill']>
    >()
    return legends.map(([legend, data]) => {
        if (legend.data) return [legend, data]

        const fills =
            fillsBySource.get(legend.dataFrom) ??
            getSharedPatternFills(bars, legend.dataFrom, patternFills)
        fillsBySource.set(legend.dataFrom, fills)
        return [
            legend,
            data.map(item => {
                const fill = fills.get(item.id)
                return fill === undefined ? item : { ...item, fill }
            }),
        ]
    })
}
