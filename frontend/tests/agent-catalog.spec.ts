import { strict as assert } from 'node:assert'
import { agents } from '../src/data/agents'

assert.equal(agents.nova.id, 'nova')
assert.equal(agents.mia.id, 'mia')
assert.ok(agents.nova.suggestedPrompts.length > 0)
assert.ok(agents.mia.suggestedPrompts.length > 0)

console.log('✓ agent-catalog: 4 assertions passed')
