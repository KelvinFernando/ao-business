import { copyLink } from '../clipboard'
import type { Element } from 'solid-js'
import { Copy, RotateCcw, Search, X } from '../icons'
import { Button } from '@ui-sdk/solid/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from '@ui-sdk/solid/command'
import { PopoverClose, PopoverContent, PopoverTitle } from '@ui-sdk/solid/popover'
import { personaFor, screenGroups, screens, variantsFor, type ScreenDef } from '../flow/registry'
import { useApp } from '../state/AppState'

export function PrototypePanel(inputProps: {
  screen: ScreenDef
  actions: Element[]
  go: (route: string, variant?: string) => void
}) {
  const { reset, showToast } = useApp()
  const personaScreens = () => screens.filter((s) => personaFor(s) === personaFor(inputProps.screen))
  const copy = async () => {
    const copied = await copyLink(window.location.href)
    showToast(copied ? 'Link copied' : 'Copy the link from your address bar.')
  }
  return (
    <PopoverContent
      class="glass prototype-panel"
      anchor="#prototype-bar"
      side="top"
      sideOffset={12}
      collisionPadding={16}
      initialFocus="[data-slot=command-input]"
    >
      <div class="row-between">
        <PopoverTitle render={(part) => <strong {...part} />}>Prototype controls</PopoverTitle>
        <PopoverClose class="glass-btn" aria-label="Close prototype panel">
          <X size={16} aria-hidden="true" />
        </PopoverClose>
      </div>
      <Command
        class="prototype-command"
        filter="contains"
        onAction={(value) => {
          const target = screens.find((item) => item.id === value)
          if (target) inputProps.go(target.id, target.variant)
        }}
      >
        <div class="prototype-search-row">
          <Search size={16} aria-hidden="true" />
          <CommandInput
            class="prototype-search"
            placeholder="Find a screen by code or title"
            aria-label="Find a screen"
          />
        </div>
        <CommandEmpty class="small muted">No screens match.</CommandEmpty>
        <CommandList class="prototype-list" aria-label="All screens">
          {screenGroups.map((group) => {
            const items = personaScreens().filter((s) => s.group === group)
            if (!items.length) return null
            return (
              <CommandGroup>
                <CommandGroupLabel class="prototype-group">{group}</CommandGroupLabel>
                {items.map((item) => (
                  <CommandItem
                    value={item.id}
                    label={`${item.code} ${item.title}`}
                    class={`prototype-screen ${item.id === inputProps.screen.id ? 'current' : ''}`}
                    aria-current={item.id === inputProps.screen.id ? 'page' : undefined}
                  >
                    <span class="code">{item.code}</span>
                    <span class="grow">{item.title}</span>
                    {item.concept && <span class="badge warning">Concept</span>}
                    {variantsFor(item).length > 1 && <span class="badge">{variantsFor(item).length}</span>}
                  </CommandItem>
                ))}
              </CommandGroup>
            )
          })}
        </CommandList>
      </Command>
      {inputProps.actions.length > 0 && (
        <div class="prototype-actions">
          <strong class="small">Screen actions</strong>
          <div class="prototype-action-row">{inputProps.actions}</div>
        </div>
      )}
      <div class="prototype-utilities">
        <Button
          class="glass-btn"
          onClick={reset}
          data-agent-confirm="Clears every answer in the prototype and starts over"
        >
          <RotateCcw size={14} aria-hidden="true" />
          Reset demo data
        </Button>
        <Button class="glass-btn" onClick={copy}>
          <Copy size={14} aria-hidden="true" />
          Copy link to this state
        </Button>
      </div>
    </PopoverContent>
  )
}
