Feature: Create a custom test

  @custom-test-create
  Scenario: A student creates a private draft with just the required details
    Given I use a desktop screen
    And I am logged in as a student
    And an active subject and an archived subject
    When I visit "/my-tests/new"
    Then the custom test creation form fits on the screen
    When I enter a custom test title and select the active subject
    And I click the button "Create draft"
    Then the custom test is saved as a private draft by "demo"
    And the custom test editor opens with its saved details

  @custom-test-create
  Scenario: An administrator creates a draft with optional details on a phone
    Given I use a phone screen
    And I am logged in as an administrator
    And an active subject and an archived subject
    When I visit "/my-tests/new"
    Then the custom test creation form fits on the screen
    And the custom test subject selector only offers active subjects
    When I enter a custom test title and select the active subject
    And I enter a description, difficulty and tags for the custom test
    And I click the button "Create draft"
    Then the custom test is saved as a private draft by "admin"
    And the custom test editor opens with its saved details

  @custom-test-create
  Scenario: A title and subject are required to create a custom test
    Given I am logged in as a student
    And an active subject and an archived subject
    When I visit "/my-tests/new"
    And I enter a custom test title and select the active subject
    And I leave the custom test title blank
    And I click the button "Create draft"
    Then the custom test form shows "Enter a title." for "Title"
    When I enter a title and leave the custom test subject unselected
    And I click the button "Create draft"
    Then the custom test form shows "Choose a subject." for "Subject"
    And no custom test creation request was sent

  @save-draft
  Scenario Outline: An author saves and reopens a draft with an incomplete question
    Given I use a <screen> screen
    And I am logged in as a student
    And my custom test is a draft
    When I open the custom test editor directly
    And I enter the draft description "Review these examples later"
    And I click the button "Add question"
    And I save the question statement "Which join keeps the unmatched rows?"
    And I click the button "Save draft"
    Then I see the draft save confirmation
    And question 1 is highlighted as incomplete
    When I sign out of the draft editing session
    And I am logged in as a student
    And I visit "/my-tests"
    And I select the My tests status "Draft"
    And I reopen my draft from My tests
    Then the draft description is "Review these examples later"
    And question 1 is "Which join keeps the unmatched rows?" and scores 1
    And question 1 is highlighted as incomplete
    And the custom test editor fits on the screen without an attempts warning

    Examples:
      | screen  |
      | desktop |
      | phone   |

  @save-draft
  Scenario: The author can stay in the editor when warned about unsaved changes
    Given I use a desktop screen
    And I am logged in as a student
    And my custom test is a draft
    When I visit "/my-tests"
    And I select the My tests status "Draft"
    And I reopen my draft from My tests
    And I click the button "Add question"
    And I save the question statement "Unsaved question"
    Then the browser warns me before reloading the draft
    And the browser warns me before going back
    And the browser warns me before leaving for My tests
    And question 1 is "Unsaved question" and scores 1
    When I click the button "Save draft"
    Then I see the draft save confirmation
    When I open "My tests" from the main navigation
    Then the My tests page opens
