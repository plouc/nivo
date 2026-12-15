import { Line, ResponsiveLine } from '@nivo/line'
import { testChartResponsiveness } from '../../helpers/responsive'
import { defaultData } from './shared'

describe('Line', () => {
    beforeEach(() => {
        cy.viewport(600, 500)
    })

    it('should support focusable points', () => {
        cy.mount(
            <Line
                width={600}
                height={500}
                margin={{ top: 100, right: 50, bottom: 50, left: 50 }}
                yScale={{ type: 'linear', stacked: true }}
                data={defaultData}
                animate={false}
                isFocusable={true}
            />
        )

        cy.get('[data-testid="line.point.A.0"]').should('exist')
        cy.get('[data-testid="line.point.A.1"]').should('exist')
        cy.get('[data-testid="line.point.A.2"]').should('exist')
        cy.get('[data-testid="line.point.A.3"]').should('exist')
        cy.get('[data-testid="line.point.A.4"]').should('exist')

        cy.get('[data-testid="line.point.B.0"]').should('exist')
        cy.get('[data-testid="line.point.B.1"]').should('exist')
        cy.get('[data-testid="line.point.B.2"]').should('exist')
        cy.get('[data-testid="line.point.B.3"]').should('exist')
        cy.get('[data-testid="line.point.B.4"]').should('exist')

        cy.get('[data-testid="line.point.A.0"]').focus()
        cy.get('svg + div').should('exist').should('contain', `x: V, y: 30`)
        cy.get('[data-testid="line.point.A.0"]').blur()
        cy.get('svg + div').should('not.exist')

        cy.get('[data-testid="line.point.A.2"]').focus()
        cy.get('svg + div').should('exist').should('contain', `x: X, y: 30`)
        cy.get('[data-testid="line.point.A.2"]').blur()
        cy.get('svg + div').should('not.exist')

        cy.get('[data-testid="line.point.B.2"]').focus()
        cy.get('svg + div').should('exist').should('contain', `x: X, y: 10`)
        cy.get('[data-testid="line.point.B.2"]').blur()
        cy.get('svg + div').should('not.exist')
    })

    it('should keep responsive slice tooltips on the correct side of the pointer', () => {
        cy.mount(
            <div style={{ width: 500, height: 300 }}>
                <ResponsiveLine
                    data={defaultData}
                    enableSlices="y"
                    animate={false}
                    sliceTooltip={() => <div>Slice tooltip</div>}
                />
            </div>
        )

        cy.get('svg').should('have.attr', 'width', '500')
        cy.get('rect[data-ref]')
            .first()
            .then($slice => {
                const bounds = $slice[0].getBoundingClientRect()
                const clientY = bounds.top + bounds.height / 2
                const leftPointer = bounds.left + 25
                const rightPointer = bounds.right - 25

                cy.wrap($slice).trigger('mousemove', { clientX: leftPointer, clientY })
                cy.contains('Slice tooltip').should($tooltip => {
                    expect($tooltip[0].getBoundingClientRect().left).to.be.greaterThan(leftPointer)
                })

                cy.wrap($slice).trigger('mousemove', { clientX: rightPointer, clientY })
                cy.contains('Slice tooltip').should($tooltip => {
                    expect($tooltip[0].getBoundingClientRect().right).to.be.lessThan(rightPointer)
                })
            })
    })

    testChartResponsiveness(defaults => (
        <ResponsiveLine
            data={defaultData}
            role="chart"
            defaultWidth={defaults?.[0]}
            defaultHeight={defaults?.[1]}
            animate={false}
        />
    ))
})
