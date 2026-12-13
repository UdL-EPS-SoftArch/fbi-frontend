Feature: Public test catalog
  In order to discover the content
  As a platform user
  I want to browse every publicly visible published test

  Background:
    Given there are published, draft, withdrawn and private tests in a subject

  Scenario: A visitor browses the newest public tests from the main navigation
    Given I am a visitor
    And I open the main page
    When I open "Catalog" from the main navigation
    Then I should be on "/tests"
    And I should see the heading "Test catalog"
    And the catalog should show the published official test with its details
    And the catalog should show the published custom test with its details
    And the catalog should not show the draft, withdrawn and private tests
    When I open the published official test from the catalog
    Then I should be on the page of the published official test

  Scenario: The page number is kept in the URL
    Given the catalog has more than one page
    When I visit "/tests"
    And I click the link "Page 2"
    Then I should be on "/tests?page=2"
    And the catalog should show page 2 as the current page

  Scenario: A page with no tests shows the empty state
    When I visit "/tests?page=999"
    Then I should see the empty state "No tests to show"

  Scenario: The catalog fits on a phone
    Given I use a phone screen
    When I visit "/tests"
    Then the page should not scroll horizontally
