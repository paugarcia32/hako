# Menu

Dropdown / context menu content. `items: [{label, icon?, dot?, kbd?, checked?, danger?, disabled?, active?, onSelect?} | {type:'separator'} | {type:'label', label}]`, `width`, `onSelect`. Arrow keys, Home and End move focus.

Positioning and open state belong to the consumer (a popover library such as Floating UI). Group commands, put shortcuts on the right, keep destructive items last and in `danger`. "Move to project" lists projects with their dots and a check on the current one.
