Feature: Create and publish a custom test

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

  @custom-test-publish
  Scenario Outline: An author publishes a valid custom test with the selected visibility
    Given I use a <screen> screen
    And I am logged in as a student
    And my custom test is a draft
    And my draft has publication questions
    When I open the custom test editor directly
    And I publish my draft as "<visibility>"
    Then my test is published with "<visibility>" visibility
    When I visit "/my-tests"
    And I select the My tests status "Published"
    Then my custom test has the badge "Published · <visibility>"
    When I open the custom test's detail page
    Then the custom test detail shows "demo" as its author
    When I search the catalog for my custom test
    Then my custom test is <catalog> in the catalog

    Examples:
      | screen  | visibility | catalog |
      | desktop | Public     | visible |
      | phone   | Private    | absent  |

  @custom-test-publish
  Scenario: Publishing an invalid draft shows every failing rule and keeps the draft
    Given I use a phone screen
    And I am logged in as a student
    And my custom test is a draft
    And my draft has publication questions
    When I open the custom test editor directly
    And I remove answer option "First option" from question 3
    And I remove answer option "First option" from question 4
    And I publish my draft as "Public"
    Then publication is rejected with multiple failing rules
    And the checklist matches every rule returned by the server
    And my test is still a draft
    When I visit "/my-tests"
    And I select the My tests status "Draft"
    Then my custom test has the badge "Draft"
    When I reopen my draft from My tests
    Then the Publish button is visible

  @publication-checklist
  Scenario Outline: Checking a draft saves the latest changes and locates the incomplete question
    Given I use a <screen> screen
    And I am logged in as a student
    And my custom test is a draft
    And my draft has publication questions
    When I open the custom test editor directly
    And I remove answer option "First option" from question 4
    And I request the publication results with "Publication check"
    Then the checklist matches every rule returned by the server
    And my test is still a draft
    When I follow the failure "Question 4 has no correct answer"
    Then question 4 is in view and focused

    Examples:
      | screen  |
      | desktop |
      | phone   |

  @publication-checklist
  Scenario: A student corrects a rejected draft and publishes the latest answers
    Given I am logged in as a student
    And my custom test is a draft
    And my draft has publication questions
    When I open the custom test editor directly
    And I remove answer option "First option" from question 4
    And I request the publication results with "Publish"
    Then the checklist matches every rule returned by the server
    And my test is still a draft
    When I follow the failure "Question 4 has no correct answer"
    And I add answer option "Replacement" to question 4
    And I mark answer option "Replacement" correct in question 4
    And I publish my draft as "Private"
    Then my test is published
    When I open the custom test editor directly
    Then question 4 has only "Replacement" marked correct

  @publication-checklist
  Scenario: A valid draft passes every check and stays unpublished
    Given I am logged in as a student
    And my custom test is a draft
    And my draft has publication questions
    When I open the custom test editor directly
    And I request the publication results with "Publication check"
    Then the checklist matches every rule returned by the server
    And every publication rule passed
    And my test is still a draft

  @publication-checklist
  Scenario: The checklist uses the server's question and option limits
    Given I am logged in as a student
    And my custom test is a draft
    And my draft has publication questions
    When I open the custom test editor directly
    And the server requires 9 questions and 3 options per question
    And I request the publication results with "Publication check"
    Then the checklist matches every rule returned by the server
    And I should see "A test needs at least 9 questions to be published"
    And I should see "Question 4 needs at least 3 answer options"

  @publication-checklist
  Scenario Outline: A failed automatic save keeps edits and stops the requested action
    Given I am logged in as a student
    And my custom test is a draft
    When I open the custom test editor directly
    And I enter the draft description "Keep my changes"
    And the draft save will fail
    And I request the publication results with "<action>"
    Then the save error stops validation and publication
    And the draft description is "Keep my changes"

    Examples:
      | action            |
      | Publication check |
      | Publish           |

  @custom-test-visibility
  Scenario Outline: An author changes the visibility of a published custom test
    Given I use a <screen> screen
    And I am logged in as a student
    And my published custom test has 1 submitted attempts and 1 in progress
    When I visit "/my-tests"
    And I select the My tests status "Published"
    Then my custom test has the badge "Published · Public"
    And the visibility switch explains private access
    And the My tests list fits on the screen
    And my custom test is visible in public listings
    When I change my custom test visibility to "Private"
    Then my custom test has the badge "Published · Private"
    When I reload the page
    Then my custom test has the badge "Published · Private"
    And my custom test is absent from public listings
    And the submitted attempts keep their saved scores
    When I open the custom test's detail page
    Then I should see "Continue"
    When I visit "/my-tests"
    And I select the My tests status "Published"
    And I change my custom test visibility to "Public"
    Then my custom test has the badge "Published · Public"
    When I reload the page
    Then my custom test has the badge "Published · Public"
    And my custom test is visible in public listings
    And the submitted attempts keep their saved scores
    When I open the custom test's detail page
    Then I should see "Continue"

    Examples:
      | screen  |
      | desktop |
      | phone   |
