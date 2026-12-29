# Facility launch display

`FacilityLaunchProvider` supplies launch status and renders a fixed, full-width ribbon only on Banquet, Café and Co-working pages. It is mounted in the public layout. The ribbon is rendered through a portal so page animations cannot change its fixed position.

`FacilityAction` preserves a button's original props and children, showing Coming Soon while disabled. `preserveContent` keeps photos and card content visible. Use `FacilityActionLabel` for a label inside those cards. Gallery, navigation and selection controls use their original components.

Super Admin can change each facility under Facility Launch. Switching to Live hides the ribbon and restores the original actions without code removal. Settings use the `facility_launch/status` CMS row, independently of TV settings.

To remove the feature, remove the provider and replace FacilityAction wrappers with native buttons, removing their facility and preserveContent props. Restore FacilityActionLabel children and remove LaunchBadge instances. Remove the admin module and backend router registration. No page content is stored in this component.

The current bow is `public/facility-launch/gift-bow.png`. It was edited from the user's supplied green gift bow with the built-in image generation tool. The prompt requested preservation of its emerald satin folds, gold trim and hanging tails, removal of the gray background and white halo, a transparent background and tight framing. The side ribbons and accessible text are rendered using CSS and HTML.

The ribbon is enlarged and static, with its centre bow preserved. Buttons show plain Coming Soon text. No small button bows, sway or shimmer are used.
