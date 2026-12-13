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
