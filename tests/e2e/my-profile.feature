Feature: My private profile
  In order to have one place for my data
  As a logged-in user
  I want to see my account details and my activity

  Scenario: A visitor is sent to the login page
    When I visit "/me"
    Then I should be on "/login?returnTo=%2Fme"

  Scenario: A student sees the account details, the activity summary and the links
    Given I am logged in as a student
    When I visit "/me"
    Then I should see the heading "My profile"
    And I should see the account detail "Username" with "demo"
    And I should see the account detail "Email" with "demo@sample.app"
    And I should see the account detail "Registered" with a date
    And I should see the account detail "Completed tests" with a number
    And I should see the account detail "Badges" with a number
    And I should see the account detail "Global position" with a position or "Not ranked yet"
    And I should see the account detail "Subject positions" with a position or "Not ranked yet"
    And the link "Edit profile" should lead to "/me/edit"
    And the link "Security" should lead to "/me/security"
    And the link "My badges" should lead to "/me/badges"
    And the link "History" should lead to "/me/history"

  Scenario: An administrator sees no positions or badges
    Given I am logged in as an administrator
    When I visit "/me"
    Then I should see the account detail "Username" with "admin"
    And I should not see "Global position"
    And I should not see "Badges"
    And I should not see the link "My badges"
    And the link "Security" should lead to "/me/security"

  Scenario: The profile fits a phone screen
    Given I am logged in as a student
    And I use a phone screen
    When I visit "/me"
    Then the page should not scroll horizontally
