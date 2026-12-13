Feature: Shared UI components
  In order to have every page look and behave the same
  As a frontend developer
  I want reusable components that work with the keyboard and have accessible names

  Scenario: The confirm dialog shows the affected item and its impact
    Given I open the components page
    When I press the button "Delete test" with the keyboard
    Then I should see the dialog "Delete test"
    And the dialog should mention "Algorithms 2024"
    And the dialog should mention "no longer be listed"

  Scenario: The confirm button cannot be clicked twice
    Given I open the components page
    When I press the button "Delete test" with the keyboard
    And I double-click "Delete" in the dialog
    Then the dialog should be closed
    And the confirmations should be 1

  Scenario: The confirm dialog can ask to type the name
    Given I open the components page
    When I press the button "Delete subject" with the keyboard
    Then "Delete subject" in the dialog should be disabled
    When I type "Databases" in the dialog
    Then "Delete subject" in the dialog should be enabled
    When I click "Delete subject" in the dialog
    Then the dialog should be closed
    And the confirmations should be 1

  Scenario: Escape closes the dialog and gives the focus back
    Given I open the components page
    When I press the button "Delete test" with the keyboard
    And I press Escape
    Then the dialog should be closed
    And the button "Delete test" should have the focus

  Scenario: The empty state explains what is missing
    Given I open the components page
    Then I should see the empty state "No tests yet"

  Scenario: Pagination works with the keyboard and keeps the page in the URL
    Given I open the components page
    Then the current page should be 1
    And "Previous" should be unavailable
    When I activate the link "Next" with the keyboard
    Then the current page should be 2
    And I should be on "/dev/components?page=2"
    And the link "Page 2" should be the current page

  Scenario: Status badges name every status
    Given I open the components page
    Then I should see the status badges:
      | Draft | Published | Withdrawn | Public | Private | Pending | In review | Resolved | Dismissed |

  Scenario: The loading skeleton is announced as loading
    Given I open the components page
    Then the loading placeholder "Loading tests…" should be announced

  Scenario: A page uses the shared loading skeleton while it loads
    Given the backend is slow to answer "/users/1"
    When I visit "/users/1"
    Then the loading placeholder "Loading user…" should be announced
    And I should see the user page for "demo"

  Scenario: Form controls can be operated with the keyboard
    Given I open the components page
    When I choose "Databases" in the "Subject" select with the keyboard
    And I check "I accept the terms" with the keyboard
    And I select the previous radio option from "Private"
    Then the selection should be "databases, accepted, public"

  Scenario: Tabs, tooltip, menu and toast can be operated with the keyboard
    Given I open the components page
    When I move to the next tab from "Overview"
    Then I should see "Details content"
    When I focus the button "More information"
    Then I should see the tooltip "Shown on hover and on keyboard focus"
    When I choose "Duplicate" in the "Actions" menu with the keyboard
    Then I should see the toast "Duplicate chosen"
    When I press the button "Show toast" with the keyboard
    Then I should see the toast "Saved"
