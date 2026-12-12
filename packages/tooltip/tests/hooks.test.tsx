import { act, create } from 'react-test-renderer'
import { useTooltipHandlers } from '../src/hooks'

describe('useTooltipHandlers', () => {
    it.each([
        [0.5, 75, 'right'],
        [0.5, 125, 'left'],
        [1, 75, 'right'],
        [1, 125, 'left'],
        [2, 75, 'right'],
        [2, 125, 'left'],
    ])('anchors a tooltip at scale %s and local x %s to the %s', (scale, x, expected) => {
        const container = { current: document.createElement('div') }
        Object.defineProperty(container.current, 'offsetWidth', { value: 200 })
        const bounds = {
            ...container.current.getBoundingClientRect(),
            width: 200 * scale,
            left: 20,
            top: 30,
        }
        jest.spyOn(container.current, 'getBoundingClientRect').mockReturnValue(bounds)

        const Probe = () => {
            const { actions, state } = useTooltipHandlers(container)
            return (
                <div
                    data-anchor={state.anchor}
                    data-position={state.position.join(',')}
                    onMouseMove={event =>
                        actions.showTooltipFromEvent(<span>Value</span>, event, 'left')
                    }
                />
            )
        }

        const probe = create(<Probe />)
        try {
            const target = probe.root.findByType('div')
            act(() => {
                target.props.onMouseMove({ clientX: 20 + x * scale, clientY: 30 + 40 * scale })
            })
            expect(target.props['data-anchor']).toBe(expected)
            expect(target.props['data-position']).toBe(`${x},40`)
        } finally {
            probe.unmount()
        }
    })
})
